from pathlib import Path
import fitz


def extract_text_from_pdf(pdf_path: Path) -> str:
    """
    Extract text from a PDF file using PyMuPDF.
    """

    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF file not found: {pdf_path}")

    text = ""

    with fitz.open(pdf_path) as document:
        for page_number, page in enumerate(document, start=1):
            page_text = page.get_text()

            if page_text:
                text += f"\n--- Page {page_number} ---\n"
                text += page_text
                text += "\n"

    return text.strip()