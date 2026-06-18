#!/usr/bin/env python3
"""
ocr_extract.py — Free macOS OCR using Apple Vision framework (via ocrmac).
Usage: python3 ocr_extract.py <image_path>
Prints extracted text to stdout. No API key needed.
"""
import sys
import os
import json

def ocr_with_vision(image_path):
    """Use Apple's Vision framework via ocrmac for free OCR."""
    try:
        from ocrmac import ocrmac
        annotations = ocrmac.OCR(image_path, recognition_level='accurate', language_preference=['en-US']).recognize()
        # annotations is a list of (text, confidence, bounding_box) tuples
        lines = [item[0] for item in annotations if item[1] > 0.3]
        return '\n'.join(lines)
    except ImportError:
        return None

def ocr_with_vision_fallback(image_path):
    """Fallback: use PyObjC Vision framework directly."""
    try:
        import Quartz
        from Foundation import NSURL
        import Vision

        input_url = NSURL.fileURLWithPath_(image_path)
        request = Vision.VNRecognizeTextRequest.alloc().init()
        request.setRecognitionLevel_(1)  # accurate
        request.setUsesLanguageCorrection_(True)

        handler = Vision.VNImageRequestHandler.alloc().initWithURL_options_(input_url, {})
        handler.performRequests_error_([request], None)

        results = request.results()
        if not results:
            return ''
        lines = []
        for obs in results:
            candidate = obs.topCandidates_(1)
            if candidate and len(candidate) > 0:
                lines.append(candidate[0].string())
        return '\n'.join(lines)
    except Exception as e:
        return None

def ocr_with_tesseract(image_path):
    """Last resort: tesseract CLI."""
    import subprocess
    import tempfile
    out = tempfile.mktemp()
    try:
        subprocess.run(['tesseract', image_path, out, '-l', 'eng', '--psm', '3'],
                       capture_output=True, timeout=30)
        txt_path = out + '.txt'
        if os.path.exists(txt_path):
            text = open(txt_path).read().strip()
            os.unlink(txt_path)
            return text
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

    text = ocr_with_vision(image_path)
    if text is None:
        text = ocr_with_vision_fallback(image_path)
    if text is None:
        text = ocr_with_tesseract(image_path)
    if text is None:
        print(json.dumps({'error': 'OCR failed: install ocrmac (pip3 install ocrmac) or tesseract (brew install tesseract)'}))
        sys.exit(1)

    print(json.dumps({'text': text.strip()}))
