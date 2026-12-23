// 快速离开再返回示例时，复用同一次 Wasm 初始化。
let wasmReady;

export async function startWebApp(canvas, wasm, signal) {
  wasmReady ??= wasm.default().catch((error) => {
    wasmReady = undefined;
    throw error;
  });
  await wasmReady;
  if (signal.aborted) return;

  const app = await wasm.create_wgpu_app(canvas.id, 1);
  // GPU 初始化期间页面可能已卸载，此时不再注册回调。
  if (signal.aborted) {
    app.free();
    return;
  }

  const observer = new ResizeObserver(([{ contentRect }]) => {
    const width = Math.round(contentRect.width * devicePixelRatio);
    const height = Math.round(contentRect.height * devicePixelRatio);
    if (width > 0 && height > 0) {
      app.resize_app(width, height);
    }
  });
  observer.observe(canvas);

  function updatePosition(event) {
    if (event.touches) event.preventDefault();
    const point = event.touches ? event.touches[0] : event;
    const rect = canvas.getBoundingClientRect();
    app.on_mouse_move(
      (point.clientX - rect.left) * devicePixelRatio,
      (point.clientY - rect.top) * devicePixelRatio,
    );
  }
  document.body.addEventListener("mousemove", updatePosition, { signal });
  canvas.addEventListener("touchmove", updatePosition, { passive: false, signal });

  function enterFrame() {
    app.enter_frame();
    frameId = requestAnimationFrame(enterFrame);
  }
  let frameId = requestAnimationFrame(enterFrame);

  // abort 会先移除上面的输入监听，再执行这里的清理。
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frameId);
    observer.disconnect();
    app.free();
  }, { once: true });
}
