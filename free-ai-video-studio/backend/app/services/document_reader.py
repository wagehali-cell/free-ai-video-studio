from pathlib import Path


def read_document_text(path: str) -> str:
    file_path = Path(path)
    ext = file_path.suffix.lower()
    try:
        if ext == ".txt":
            return file_path.read_text(encoding="utf-8", errors="ignore")[:4000]
        if ext == ".pdf":
            from pypdf import PdfReader

            reader = PdfReader(str(file_path))
            return "\n".join((page.extract_text() or "") for page in reader.pages)[:4000]
        if ext == ".docx":
            from docx import Document

            document = Document(str(file_path))
            return "\n".join(paragraph.text for paragraph in document.paragraphs)[:4000]
    except Exception:
        return ""
    return ""
