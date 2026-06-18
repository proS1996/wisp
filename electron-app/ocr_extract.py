#!/usr/bin/env python3
"""
ocr_extract.py — Free macOS OCR using Apple Vision framework.
Usage: python3 ocr_extract.py <image_path>
Prints JSON to stdout. No API key needed.

Method priority:
  1. ocrmac (pip3 install ocrmac)
  2. PyObjC Vision (built into macOS Python / brew python3)
  3. Swift CLI one-liner (always available on macOS, zero install)
  4. Tesseract (brew install tesseract)
"""
import sys
import os
import json
import subprocess
import tempfile

def ocr_with_ocrmac(image_path):
    """pip3 install ocrmac"""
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
    """Uses PyObjC Vision — available in system Python or brew python3."""
    try:
        # Lazy imports so we don't crash on non-mac or missing pyobjc
        from Foundation import NSURL  # noqa
        import Vision                  # noqa

        abs_path = os.path.abspath(image_path)
        url = NSURL.fileURLWithPath_(abs_path)

        req = Vision.VNRecognizeTextRequest.alloc().init()
        req.setRecognitionLevel_(1)          # 1 = accurate
        req.setUsesLanguageCorrection_(True)

        handler = Vision.VNImageRequestHandler.alloc().initWithURL_options_(url, {})
        success, err = handler.performRequests_error_([req], None)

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

SWIFT_SCRIPT = r"""
import Vision
import AppKit

let path = CommandLine.arguments[1]
guard let img = NSImage(contentsOfFile: path),
      let cgImg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    print("ERROR: could not load image")
    exit(1)
}

let req = VNRecognizeTextRequest()
req.recognitionLevel = .accurate
req.usesLanguageCorrection = true

let handler = VNImageRequestHandler(cgImage: cgImg, options: [:])
try? handler.perform([req])

let lines = (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }
print(lines.joined(separator: "\n"))
"""

def ocr_with_swift(image_path):
    """
    Writes a tiny Swift script and runs it with `swift -`.
    Swift is pre-installed on every Mac with Xcode or Command Line Tools.
    No pip, no brew required.
    """
    try:
        # Write Swift source to a temp file
        fd, swift_path = tempfile.mkstemp(suffix='.swift')
        try:
            with os.fdopen(fd, 'w') as f:
                f.write(SWIFT_SCRIPT)

            result = subprocess.run(
                ['swift', swift_path, os.path.abspath(image_path)],
                capture_output=True, text=True, timeout=30
            )
            out = result.stdout.strip()
            if result.returncode == 0 and out and not out.startswith('ERROR:'):
                return out
        finally:
            try:
                os.unlink(swift_path)
            except Exception:
                pass
    except FileNotFoundError:
        pass  # swift not found
    except Exception:
        pass
    return None

def ocr_with_tesseract(image_path):
    """brew install tesseract"""
    try:
        out_base = tempfile.mktemp()
        result = subprocess.run(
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
        text = ocr_with_swift(image_path)

    if text is None:
        text = ocr_with_tesseract(image_path)

    if text is None:
        print(json.dumps({
            'error': (
                'OCR failed. AcePrep tried 4 methods:\n\n'
                '• ocrmac (not installed)\n'
                '• PyObjC Vision (not available)\n'
                '• Swift Vision (swift not found — install Xcode Command Line Tools)\n'
                '• Tesseract (not installed)\n\n'
                'Quickest fix — install Xcode CLT (free, no account):\n'
                '  xcode-select --install\n\n'
                'Or install ocrmac:\n'
                '  pip3 install ocrmac\n\n'
                'Or install Tesseract:\n'
                '  brew install tesseract'
            )
        }))
        sys.exit(1)

    print(json.dumps({'text': text.strip()}))
