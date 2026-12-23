use regex::Regex;
use serde::{Deserialize, Serialize};
use std::process::Command;

// --- 1. Structures correspondant exactement au JSON de nbocr ---

#[derive(Debug, Deserialize)]
pub struct NbOcrOutput {
    pub file: String,
    pub results: Vec<NbOcrItem>,
}

#[derive(Debug, Deserialize, Clone)]
pub struct NbOcrItem {
    pub text: String,
    pub confidence: f32,
    pub bbox: Bbox,
}

#[derive(Debug, Deserialize, Clone)]
pub struct Bbox {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

// --- 2. Structure comptable renvoyée au frontend Tauri ---

#[derive(Debug, Serialize)]
pub struct InvoiceLine {
    pub description: String,
    pub amount: f64,
}

#[derive(Debug, Serialize)]
pub struct ParsedInvoice {
    pub invoice_number: Option<String>,
    pub issue_date: Option<String>,
    pub siret: Option<String>,
    pub account_number: Option<String>,
    pub subtotal_ht: Option<f64>,
    pub tax_tva: Option<f64>,
    pub total_ttc: Option<f64>,
    pub is_math_valid: bool, // Garde-fou : HT + TVA == TTC
    pub lines: Vec<InvoiceLine>,
    pub raw_lines: Vec<String>,
}

// --- 3. Exécution de nbocr et parsing ---

#[tauri::command]
pub async fn scan_invoice_with_nbocr(image_path: String) -> Result<ParsedInvoice, String> {
    tokio::task::spawn_blocking(move || {
        let output = Command::new("C:\\Program Files\\newbee_ocr_cli\\bin\\nbocr.exe")
            .args(["recognize", &image_path, "-f", "json"])
            .output()
            .map_err(|e| format!("Impossible de lancer nbocr : {}", e))?;

        if !output.status.success() {
            return Err(format!(
                "Erreur nbocr : {}",
                String::from_utf8_lossy(&output.stderr)
            ));
        }

        let stdout = String::from_utf8_lossy(&output.stdout);

        // Ignorer la ligne "The device supports: ..." avant le JSON
        let json_start = stdout
            .find('{')
            .ok_or_else(|| "Aucun JSON trouvé dans la sortie de nbocr".to_string())?;
        let ocr_data: NbOcrOutput = serde_json::from_str(&stdout[json_start..])
            .map_err(|e| format!("Erreur de parsing JSON : {}", e))?;

        Ok(parse_invoice_items(ocr_data.results))
    })
    .await
    .map_err(|e| format!("Erreur asynchrone : {}", e))?
}

fn parse_invoice_items(mut items: Vec<NbOcrItem>) -> ParsedInvoice {
    // Regroupement par coordonnée Y (tolérance de 15 pixels pour rester sur la même ligne)
    items.sort_by_key(|i| i.bbox.y);
    let mut rows: Vec<Vec<NbOcrItem>> = Vec::new();

    for item in items {
        if let Some(last_row) = rows.last_mut() {
            if (last_row[0].bbox.y - item.bbox.y).abs() <= 15 {
                last_row.push(item);
                continue;
            }
        }
        rows.push(vec![item]);
    }

    // Tri horizontal (X) à l'intérieur de chaque ligne
    let mut raw_lines = Vec::new();
    for row in &mut rows {
        row.sort_by_key(|i| i.bbox.x);
        let text = row
            .iter()
            .map(|i| i.text.trim())
            .collect::<Vec<_>>()
            .join(" | ");
        raw_lines.push(text);
    }

    // Regex pour l'extraction déterministe
    let re_inv_num = Regex::new(r"#([A-Za-z0-9\-]+)").unwrap();
    let re_date = Regex::new(r"(\d{2}/\d{2}/\d{4})").unwrap();
    let re_siret = Regex::new(r"(?i)siret\s*[:：]?\s*([0-9\s\-]+)").unwrap();
    let re_account = Regex::new(r"(?i)n°?\s*de\s*compte\s*([0-9\s]+)").unwrap();
    let re_amount = Regex::new(r"(\d+(?:[.,]\d{1,2})?)\s*€").unwrap();

    let mut invoice_number = None;
    let mut issue_date = None;
    let mut siret = None;
    let mut account_number = None;
    let mut subtotal_ht = None;
    let mut tax_tva = None;
    let mut total_ttc = None;
    let mut lines = Vec::new();

    for row in &rows {
        let joined = row
            .iter()
            .map(|i| i.text.as_str())
            .collect::<Vec<_>>()
            .join(" ");
        let lower = joined.to_lowercase();

        if invoice_number.is_none() {
            if let Some(cap) = re_inv_num.captures(&joined) {
                invoice_number = Some(cap[1].to_string());
            }
        }
        if issue_date.is_none() {
            if let Some(cap) = re_date.captures(&joined) {
                issue_date = Some(cap[1].to_string());
            }
        }
        if siret.is_none() {
            if let Some(cap) = re_siret.captures(&joined) {
                siret = Some(cap[1].trim().to_string());
            }
        }
        if account_number.is_none() {
            if let Some(cap) = re_account.captures(&joined) {
                account_number = Some(cap[1].trim().to_string());
            }
        }

        // Extraction d'un montant éventuel sur la ligne
        let amount = re_amount
            .captures(&joined)
            .and_then(|c| c[1].replace(',', ".").parse::<f64>().ok());

        if let Some(val) = amount {
            if lower.contains("sous total") || lower.contains("sous-total") || lower.contains("total ht") {
                subtotal_ht = Some(val);
            } else if lower.contains("tva") {
                tax_tva = Some(val);
            } else if lower.contains("total") {
                total_ttc = Some(val);
            } else if row.len() >= 2 {
                // C'est une ligne de prestation (description à gauche, montant à droite)
                let desc = row[0].text.trim().to_string();
                lines.push(InvoiceLine {
                    description: desc,
                    amount: val,
                });
            }
        }
    }

    // Vérification mathématique automatique : HT + TVA == TTC
    let is_math_valid = match (subtotal_ht, tax_tva, total_ttc) {
        (Some(ht), Some(tva), Some(ttc)) => ((ht + tva) - ttc).abs() < 0.02,
        _ => false,
    };

    ParsedInvoice {
        invoice_number,
        issue_date,
        siret,
        account_number,
        subtotal_ht,
        tax_tva,
        total_ttc,
        is_math_valid,
        lines,
        raw_lines,
    }
}