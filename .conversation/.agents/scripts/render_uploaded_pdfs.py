import fitz
from pathlib import Path

out_dir = Path(".agents/outputs/pdf-renders")
out_dir.mkdir(parents=True, exist_ok=True)

for pdf_path in [
    Path("attached_assets/Dictionary_on_Accessibility_1788849331143.pdf"),
    Path("attached_assets/Access_Audit_Checklist_1788849331144.pdf"),
]:
    doc = fitz.open(pdf_path)
    print(f"{pdf_path.name}: {doc.page_count} pages")
    for index, page in enumerate(doc):
        pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
        output = out_dir / f"{pdf_path.stem}-page-{index + 1:02d}.png"
        pix.save(output)
    print(f"Rendered {pdf_path.name}")