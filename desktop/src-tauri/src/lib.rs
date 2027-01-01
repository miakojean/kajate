use tauri::{Emitter, Manager};

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn get_os_platform() -> &'static str {
    std::env::consts::OS
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            println!("[single-instance] args: {:?}", args);

            let windows = app.webview_windows();
            println!(
                "[single-instance] fenêtres actives: {:?}",
                windows.keys().collect::<Vec<_>>()
            );

            if let Some(window) = windows.get("main").or_else(|| windows.values().next()) {
                if let Err(e) = window.unminimize() {
                    eprintln!("[single-instance] unminimize err: {e}");
                }
                if let Err(e) = window.show() {
                    eprintln!("[single-instance] show err: {e}");
                }
                // Contourne la protection anti-vol de focus de Windows
                let _ = window.set_always_on_top(true);
                if let Err(e) = window.set_focus() {
                    eprintln!("[single-instance] set_focus err: {e}");
                }
                let _ = window.set_always_on_top(false);
            } else {
                eprintln!("[single-instance] aucune fenêtre trouvée");
            }

            if let Some(url) = args
                .into_iter()
                .map(|a| a.trim_matches('"').to_string())
                .find(|a| a.to_ascii_lowercase().starts_with("kajate:"))
            {
                println!("[single-instance] URL reçue: {url}");
                if let Err(e) = app.emit("deep-link-url", url) {
                    eprintln!("[single-instance] emit err: {e}");
                }
            } else {
                println!("[single-instance] aucune URL kajate: dans args");
            }
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(any(target_os = "linux", all(debug_assertions, windows)))]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                app.deep_link().register_all()?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![greet, get_os_platform])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
