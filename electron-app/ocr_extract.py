#!/usr/bin/env python3
"""
ocr_extract.py — Free macOS OCR using Apple Vision framework.
Usage: python3 ocr_extract.py <image_path>
Prints JSON to stdout. No API key needed.
"""
import sys
import os
import json
import subprocess
import tempfile

def ocr_with_ocrmac(image_path):
    try:
        from ocrmac import ocrmac as _ocrmac
        anns = _ocrmac.OCR(image_path, recognition_level='accurate',
                           language_preference=['en-US']).recognize()
        lines = [a[0] for a in anns if a[1] > 0.3]
        return '\n'.join(lines) or None
    except ImportError:
        return None
    except Exception:
        return None

def ocr_with_pyobjc(image_path):
    try:
        from Foundation import NSURL
        import Vision

        abs_path = os.path.abspath(image_path)
        url = NSURL.fileURLWithPath_(abs_path)

        req = Vision.VNRecognizeTextRequest.alloc().init()
        req.setRecognitionLevel_(1)
        req.setUsesLanguageCorrection_(True)

        handler = Vision.VNImageRequestHandler.alloc().initWithURL_options_(url, {})
        handler.performRequests_error_([req], None)

        results = req.results()
        if not results:
            return ''
        lines = []
        for obs in results:
            cands = obs.topCandidates_(1)
            if cands and len(cands) > 0:
                lines.append(str(cands[0].string()))
        return '\n'.join(lines)
    except Exception:
        return None

# Use osascript (AppleScript/JXA) to call Vision via Objective-C bridge.
# This works on EVERY Mac with CLT — no python packages needed.
OBJC_SCRIPT = r"""
ObjC.import('Vision');
ObjC.import('AppKit');
ObjC.import('Foundation');

function run(args) {
    var imagePath = $.NSString.alloc.initWithUTF8String(args[0]);
    var imageURL = $.NSURL.fileURLWithPath(imagePath);
    var image = $.NSImage.alloc.initWithContentsOfURL(imageURL);

    if (!image.isValid) {
        return JSON.stringify({error: 'Could not load image: ' + args[0]});
    }

    var cgImageRef = image.CGImageForProposedRectContextHints(null, null, null);
    var handler = $.VNImageRequestHandler.alloc.initWithCGImageOptions(cgImageRef, {});
    var request = $.VNRecognizeTextRequest.alloc.init;
    request.recognitionLevel = 1;
    request.usesLanguageCorrection = true;

    handler.performRequestsError($.NSArray.arrayWithObject(request), $());

    var results = request.results;
    var lines = [];
    for (var i = 0; i < results.count; i++) {
        var obs = results.objectAtIndex(i);
        var candidates = obs.topCandidatesCount(1);
        if (candidates.count > 0) {
            lines.push(ObjC.unwrap(candidates.objectAtIndex(0).string));
        }
    }
    return JSON.stringify({text: lines.join('\n')});
}
"""

def ocr_with_osascript(image_path):
    """
    Uses osascript with JXA (JavaScript for Automation) + ObjC bridge.
    Works on every Mac — osascript is always available, no installs needed.
    """
    try:
        fd, js_path = tempfile.mkstemp(suffix='.js')
        try:
            with os.fdopen(fd, 'w') as f:
                f.write(OBJC_SCRIPT)
            result = subprocess.run(
                ['osascript', '-l', 'JavaScript', js_path,
                 os.path.abspath(image_path)],
                capture_output=True, text=True, timeout=30
            )
            out = result.stdout.strip()
            if out:
                # osascript may print extra lines; find the JSON
                for line in reversed(out.split('\n')):
                    line = line.strip()
                    if line.startswith('{'):
                        data = json.loads(line)
                        if 'text' in data:
                            return data['text']
                        if 'error' in data:
                            return None
        finally:
            try:
                os.unlink(js_path)
            except Exception:
                pass
    except Exception:
        pass
    return None

def ocr_with_swift(image_path):
    """
    Swift Vision — requires swift CLI (Xcode CLT).
    Note: first run may be slow due to swift compilation cache warm-up.
    """
    swift_src = r"""
import Vision
import AppKit

let path = CommandLine.arguments[1]
guard let img = NSImage(contentsOfFile: path),
      let cgImg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    print("{\"error\": \"could not load image\"}")
    exit(1)
}
let req = VNRecognizeTextRequest()
req.recognitionLevel = .accurate
req.usesLanguageCorrection = true
let handler = VNImageRequestHandler(cgImage: cgImg, options: [:])
try? handler.perform([req])
let lines = (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }
let escaped = lines.joined(separator: "\n")
    .replacingOccurrences(of: "\\", with: "\\\\")
    .replacingOccurrences(of: "\"", with: "\\\"")
    .replacingOccurrences(of: "\n", with: "\\n")
print("{\"text\": \"\(escaped)\"}")
"""
    try:
        fd, swift_path = tempfile.mkstemp(suffix='.swift')
        try:
            with os.fdopen(fd, 'w') as f:
                f.write(swift_src)
            result = subprocess.run(
                ['swift', swift_path, os.path.abspath(image_path)],
                capture_output=True, text=True, timeout=60
            )
            out = result.stdout.strip()
            if result.returncode == 0 and out:
                for line in reversed(out.split('\n')):
                    line = line.strip()
                    if line.startswith('{'):
                        data = json.loads(line)
                        if 'text' in data:
                            return data['text']
        finally:
            try:
                os.unlink(swift_path)
            except Exception:
                pass
    except FileNotFoundError:
        pass
    except Exception:
        pass
    return None

def ocr_with_tesseract(image_path):
    try:
        out_base = tempfile.mktemp()
        subprocess.run(
            ['tesseract', os.path.abspath(image_path), out_base, '-l', 'eng', '--psm', '3'],
            capture_output=True, timeout=30
        )
        txt_path = out_base + '.txt'
        if os.path.exists(txt_path):
            text = open(txt_path).read().strip()
            try:
                os.unlink(txt_path)
            except Exception:
                pass
            return text or None
    except FileNotFoundError:
        pass
    except Exception:
        pass
    return None


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'No image path provided'}))
        sys.exit(1)

    image_path = sys.argv[1]
    if not os.path.exists(image_path):
        print(json.dumps({'error': f'Image not found: {image_path}'}))
        sys.exit(1)

    text = ocr_with_ocrmac(image_path)

    if text is None:
        text = ocr_with_pyobjc(image_path)

    if text is None:
        text = ocr_with_osascript(image_path)

    if text is None:
        text = ocr_with_swift(image_path)

    if text is None:
        text = ocr_with_tesseract(image_path)

    if text is None:
        print(json.dumps({
            'error': (
                'OCR failed — all methods tried:\n\n'
                '• ocrmac: not installed\n'
                '• PyObjC Vision: not available\n'
                '• osascript/JXA: failed\n'
                '• swift: failed or not found\n'
                '• tesseract: not installed\n\n'
                'Run this in Terminal to fix instantly:\n'
                '  pip3 install ocrmac\n\n'
                'No pip3? Install it:\n'
                '  curl https://bootstrap.pypa.io/get-pip.py | python3'
            )
        }))
        sys.exit(1)

    print(json.dumps({'text': text.strip()}))
