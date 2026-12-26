use rusqlite::{Connection, Result};

pub fn init_db(db_path: &str) -> Result<Connection> {
    let conn = Connection::open(db_path)?;

    conn.execute_batch(
        "
        -- 1. En-tête de la pièce comptable (facture)
        CREATE TABLE IF NOT EXISTS journal_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_number TEXT,
            issue_date TEXT NOT NULL,
            journal_code TEXT NOT NULL DEFAULT 'ACH', -- ACH = Achats, VTE = Ventes
            siret TEXT,
            status TEXT NOT NULL DEFAULT 'DRAFT',     -- DRAFT (brouillon) ou POSTED (validé)
            total_ht REAL NOT NULL,
            total_tva REAL NOT NULL,
            total_ttc REAL NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 2. Lignes d'écriture comptable (partie double)
        CREATE TABLE IF NOT EXISTS journal_lines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entry_id INTEGER NOT NULL,
            account_code TEXT NOT NULL, -- ex: 6061, 44566, 401000
            label TEXT NOT NULL,
            debit REAL NOT NULL DEFAULT 0.0,
            credit REAL NOT NULL DEFAULT 0.0,
            FOREIGN KEY(entry_id) REFERENCES journal_entries(id) ON DELETE CASCADE
        );

        -- 3. Règles locales par fournisseur (apprentissage façon Odoo)
        CREATE TABLE IF NOT EXISTS supplier_rules (
            siret TEXT PRIMARY KEY,
            supplier_name TEXT,
            default_expense_account TEXT NOT NULL, -- ex: 606000 ou 626000
            default_supplier_account TEXT NOT NULL DEFAULT '401000'
        );
        ",
    )?;

    Ok(conn)
}