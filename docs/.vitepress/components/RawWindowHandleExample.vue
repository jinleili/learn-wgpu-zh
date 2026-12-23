<template>
    <div id="wgpu-container">
        <canvas ref="canvas" id="wgpu-canvas" raw-window-handle="1" style="z-index: -1;"></canvas>
        <div v-if="showAlert" style="color: #353535;margin-top: 20px;" class="loading-overlay">
            <div style="line-height: 40px;">此浏览器版本不支持 WebGPU</div>
            <div style="font-size: 16px;color: #999999;">
                请使用 Chrome / Edge 113+，Arc 或者 Safari 26
            </div>
        </div>
        <div v-if="error" class="loading-overlay">{{ error }}</div>
        <div v-if="loading" class="loading-overlay">
            正在加载 WASM 模块 ...
        </div>
    </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { startWebApp } from '../../../code/integration-and-debugging/wgpu_in_web/public/web_app.mjs'

const canvas = ref(null)
const showAlert = ref(false)
const loading = ref(true)
const error = ref('')
const lifetime = new AbortController()

onBeforeUnmount(() => lifetime.abort())

onMounted(async () => {
    try {
        const adapter = await navigator.gpu?.requestAdapter().catch(() => null)
        if (!adapter) {
            showAlert.value = true
            return
        }
        if (lifetime.signal.aborted) return

        // 使用完整 URL，避免开发服务器给 public 下的绑定文件追加 ?import。
        const url = window.location.origin + withBase('/wasm/wgpu-in-web.js')
        const wasm = await import(/* @vite-ignore */ url)
        await startWebApp(canvas.value, wasm, lifetime.signal)
    } catch (err) {
        error.value = `示例启动失败：${err}`
    } finally {
        loading.value = false
    }
})
</script>

<style scoped>
.wgpu-container {
    display: flex;
    position: relative;
    width: 50vw;
    height: 35vw;
    min-width: 600px;
    min-height: 300px;
    margin: auto;
}

canvas {
    width: 100%;
    height: 100%;
    display: block;
    background-color: gainsboro;
}

.loading-overlay {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    /* 可选的额外样式 */
    background-color: rgba(255, 255, 255, 0.8);
    padding: 10px 20px;
    border-radius: 5px;
    font-size: 18px;
    color: #333;
    text-align: center;
}
</style>
