#![forbid(unsafe_code)]

use crate::wgpu_app::WgpuApp;
use app_surface::AppSurface;
use glam::{uvec2, vec2};
use std::sync::Once;
use utils::init_logger;
use wasm_bindgen::prelude::*;

/// 由 wasm-bindgen 导出为 JS 对象，应用实例的所有权留在 Rust 侧。
#[wasm_bindgen]
pub struct WebApp {
    inner: WgpuApp,
}

/// canvas_handle 只用于标识画布。
#[wasm_bindgen]
pub async fn create_wgpu_app(canvas_id: &str, canvas_handle: u32) -> WebApp {
    // 在文档站反复进入示例时，同一个 Wasm 模块只注册一次全局日志。
    static LOGGER: Once = Once::new();
    LOGGER.call_once(init_logger);

    let surface = AppSurface::from_canvas(canvas_id, canvas_handle).await;
    let inner = WgpuApp::new(surface).await;

    log::info!("wgpu app 创建成功");
    WebApp { inner }
}

#[wasm_bindgen]
impl WebApp {
    pub fn enter_frame(&mut self) {
        let _ = self.inner.render();
    }

    pub fn resize_app(&mut self, width: u32, height: u32) {
        log::info!("resize_app: {}, {}", width, height);
        self.inner.set_window_resized(uvec2(width, height));
    }

    pub fn on_mouse_move(&mut self, x: f32, y: f32) {
        self.inner.cursor_moved(vec2(x, y));
    }
}
