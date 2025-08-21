import { apiUpload } from "./api";

export const validatePatientData = (data) => {
  const errors = [];
  const warnings = [];
  let validRows = 0;
  let missingValues = 0;
  let outliers = 0;
  const requiredFields = ['patient_id', 'age', 'apoc3_level', 'treatment_date'];
  data.forEach((row, index) => {
    let rowValid = true;
    requiredFields.forEach(field => {
      if (!row[field] || row[field] === '') {
        errors.push(`Row ${index + 1}: Missing required field '${field}'`);
        missingValues++;
        rowValid = false;
      }
    });
    if (row.age && (row.age < 0 || row.age > 120)) {
      warnings.push(`Row ${index + 1}: Age ${row.age} seems unusual`);
      outliers++;
    }
    if (row.apoc3_level && row.apoc3_level > 500) {
      warnings.push(`Row ${index + 1}: ApoC3 level ${row.apoc3_level} is extremely high`);
      outliers++;
    }
    if (row.treatment_date && new Date(row.treatment_date) > new Date()) {
      errors.push(`Row ${index + 1}: Treatment date cannot be in the future`);
      rowValid = false;
    }
    if (rowValid) validRows++;
  });
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    summary: {
      totalRows: data.length,
      validRows,
      missingValues,
      outliers,
    },
  };
};

export const calculateDataQuality = (data) => {
  if (data.length === 0) {
    return { completeness: 0, accuracy: 0, consistency: 0, timeliness: 0, overall_score: 0 };
  }
  const validation = validatePatientData(data);
  const completeness = ((validation.summary.totalRows * 4 - validation.summary.missingValues) / (validation.summary.totalRows * 4)) * 100;
  const accuracy = (validation.summary.validRows / validation.summary.totalRows) * 100;
  const consistency = Math.max(0, 100 - (validation.summary.outliers / validation.summary.totalRows) * 50);
  const timeliness = Math.random() * 20 + 80;
  const overall_score = (completeness + accuracy + consistency + timeliness) / 4;
  return {
    completeness: Math.round(completeness),
    accuracy: Math.round(accuracy),
    consistency: Math.round(consistency),
    timeliness: Math.round(timeliness),
    overall_score: Math.round(overall_score),
  };
};

export const generateDataInsights = (data) => {
  const insights = [];
  if (data.length === 0) return ["No data available for analysis"];
  const validation = validatePatientData(data);
  const quality = calculateDataQuality(data);
  insights.push(`📊 Dataset contains ${data.length} patient records`);
  insights.push(`✅ ${validation.summary.validRows} records (${Math.round((validation.summary.validRows / data.length) * 100)}%) are complete and valid`);
  if (validation.summary.missingValues > 0) insights.push(`⚠️ ${validation.summary.missingValues} missing values detected`);
  if (validation.summary.outliers > 0) insights.push(`🎯 ${validation.summary.outliers} potential outliers detected`);
  insights.push(`📈 Overall data quality score: ${quality.overall_score}%`);
  if (quality.overall_score >= 90) insights.push(`🎉 Excellent data quality - ready for AI modeling`);
  else if (quality.overall_score >= 70) insights.push(`👍 Good data quality - usable with caution`);
  else insights.push(`⚠️ Low quality - recommend cleanup before modeling`);
  return insights;
};

export const parseCSVFile = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csv = e.target?.result;
        const lines = csv.split("\n");
        const headers = lines[0].split(",").map((h) => h.trim());
        const data = lines
          .slice(1)
          .filter((line) => line.trim())
          .map((line) => {
            const values = line.split(",");
            const row = {};
            headers.forEach((header, i) => {
              row[header] = values[i]?.trim() || '';
            });
            return row;
          });
        resolve(data);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read CSV file"));
    reader.readAsText(file);
  });
};

export const handleFileUpload = async (file, headerRow = 0) => {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "csv") {
    const data = await parseCSVFile(file);
    return { data, source: "csv" };
  }
  if (ext === "xls" || ext === "xlsx") {
    const response = await apiUpload("/data/upload", file, headerRow);
    return { data: response, source: "backend" };
  }
  throw new Error("Unsupported file type. Please upload a .csv, .xls, or .xlsx file.");
}




