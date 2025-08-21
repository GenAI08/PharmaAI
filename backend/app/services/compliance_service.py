# GxP PDF reporting and decision trail
from fpdf import FPDF
from datetime import datetime
import os

def export_decision_log_to_pdf(logs: list, output_dir="logs"):
    os.makedirs(output_dir, exist_ok=True)
    filename = f"{output_dir}/compliance_log_{datetime.now().isoformat()}.pdf"
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Arial", size=12)

    for entry in logs:
        line = f"{entry['timestamp']} - {entry['action']} - {entry['user']}"
        pdf.cell(200, 10, txt=line, ln=1, align='L')

    pdf.output(filename)
    return filename
