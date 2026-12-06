import { initCommon } from "./common.js"

initCommon()

/* =========================================================
   首页 · 演示分镜控制器
   光标拖选 → 半透明底+虚线 → 松手纯黑+浮层 → 白色/模糊 → 自定义文字 → 成品停留 → 循环
   窄屏 / reduced-motion 降级为四种效果同框的静态图
   ========================================================= */
;(function () {
  const paper = document.querySelector(".paper")
  const region = document.getElementById("phoneRegion")
  const selbox = document.getElementById("selbox")
  const toolpop = document.getElementById("toolpop")
  const cursor = document.getElementById("demoCursor")
  const demoCard = document.getElementById("demoCard")
  if (!paper || !region || !cursor || !demoCard) return

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
  const narrow = window.matchMedia("(max-width: 760px)")
  let run = 0

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

  function place(node, x, y) {
    node.style.left = x + "px"
    node.style.top = y + "px"
  }

  function regionBox() {
    return {
      x: region.offsetLeft,
      y: region.offsetTop,
      w: region.offsetWidth,
      h: region.offsetHeight
    }
  }
  function placeTool() {
    const b = regionBox()
    toolpop.style.left =
      Math.max(
        8,
        Math.min(
          b.x + b.w / 2 - toolpop.offsetWidth / 2,
          paper.clientWidth - toolpop.offsetWidth - 8
        )
      ) + "px"
    toolpop.style.top = b.y + b.h + 12 + "px"
  }

  function reset() {
    region.className = "pf-region"
    selbox.style.opacity = 0
    toolpop.style.opacity = 0
    toolpop.style.transform = "translate(0,-6px)"
    cursor.style.opacity = 0
    ;["tpText", "tpRegion", "tpWhite", "tpBlur", "tpCustom", "tpUndo"].forEach(
      (id) => {
        const el = document.getElementById(id)
        if (el) el.classList.remove("on")
      }
    )
  }

  function staticMode() {
    ++run
    demoCard.classList.add("demo-static")
    reset()
    region.classList.add("demo-black") // 成品：纯黑遮盖
    cursor.style.opacity = 0
  }

  async function play() {
    const current = ++run
    demoCard.classList.remove("demo-static")
    reset()
    const b = regionBox()

    // 成品画面先停留
    region.classList.add("demo-black")
    await sleep(1400)
    if (current !== run) return

    // 光标出现，慢速移动到起点
    region.className = "pf-region"
    place(cursor, b.x - 22, b.y - 10)
    cursor.style.opacity = 1
    await sleep(420)
    if (current !== run) return

    // 拖选：半透明底 + 虚线框跟随
    place(selbox, -6, -3)
    selbox.style.width = "0px"
    selbox.style.height = b.h + 6 + "px"
    selbox.style.opacity = 1
    region.classList.add("demo-select")
    for (let i = 1; i <= 8; i++) {
      place(cursor, b.x - 22 + ((b.w + 34) * i) / 8, b.y - 10)
      selbox.style.width = (b.w * i) / 8 + 12 + "px"
      await sleep(105)
      if (current !== run) return
    }
    await sleep(260)
    if (current !== run) return

    // 松手：纯黑 + 浮层
    region.classList.remove("demo-select")
    region.classList.add("demo-black")
    selbox.style.opacity = 0
    placeTool()
    toolpop.style.opacity = 1
    requestAnimationFrame(() => {
      toolpop.style.transform = "translate(0,0)"
    })
    const tText = document.getElementById("tpText")
    if (tText) tText.classList.add("on")
    await sleep(560)
    if (current !== run) return

    // 切换：白色覆盖
    const tpW = document.getElementById("tpWhite")
    if (tText) tText.classList.remove("on")
    if (tpW) {
      tpW.classList.add("on")
      place(
        cursor,
        parseFloat(toolpop.style.left) + tpW.offsetLeft + 8,
        parseFloat(toolpop.style.top) + 6
      )
    }
    region.className = "pf-region demo-white"
    await sleep(520)
    if (current !== run) return

    // 切换：模糊
    const tpB = document.getElementById("tpBlur")
    if (tpW) tpW.classList.remove("on")
    if (tpB) {
      tpB.classList.add("on")
      place(
        cursor,
        parseFloat(toolpop.style.left) + tpB.offsetLeft + 8,
        parseFloat(toolpop.style.top) + 6
      )
    }
    region.className = "pf-region demo-blur"
    await sleep(520)
    if (current !== run) return

    // 点击 A：自定义文字
    const tpC = document.getElementById("tpCustom")
    if (tpB) tpB.classList.remove("on")
    if (tpC) {
      tpC.classList.add("on")
      place(
        cursor,
        parseFloat(toolpop.style.left) + tpC.offsetLeft + 8,
        parseFloat(toolpop.style.top) + 4
      )
      await sleep(220) // 点击前停半拍
      if (current !== run) return
      tpC.style.transform = "scale(.9)"
      await sleep(120)
      if (current !== run) return
      tpC.style.transform = ""
    }
    region.className = "pf-region demo-custom"
    await sleep(760)
    if (current !== run) return

    // 回到成品，浮层淡出，光标淡出
    toolpop.style.opacity = 0
    toolpop.style.transform = "translate(0,-6px)"
    region.className = "pf-region demo-black"
    cursor.style.opacity = 0
    await sleep(3000) // 循环前保留成品几秒
    if (current !== run) return

    play() // 下一轮
  }

  function decide() {
    if (reduce.matches || narrow.matches) staticMode()
    else play()
  }

  // 点击「看操作演示」时重播一次
  document.querySelectorAll('a[href="#demo"]').forEach((a) => {
    a.addEventListener("click", () => {
      if (!reduce.matches && !narrow.matches) {
        play()
      }
    })
  })

  let resizeTimer
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(decide, 220)
  })

  reduce.addEventListener("change", decide)
  narrow.addEventListener("change", decide)

  decide()
})()
