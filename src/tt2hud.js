// Tornado Time 2: the in-round HUD in Tornado Time 1's look (dark chips, gold numbers, lime pause button, round minimap).
// Pure CSS overrides over game.js / minimap.js / radio.js / ui.js / targets.js / be.js; call tt2Hud() once at startup.
const CSS = `
/* top chips */
#zd-top{right:64px!important;gap:4px!important;padding-left:8px!important;padding-right:4px!important;justify-content:flex-start!important;font-weight:900!important}
.zd-pill{background:#0b1416c4!important;border:2px solid #ffffff55!important;border-radius:9px!important;padding:3px 7px!important;gap:4px!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;color:#fff!important}
.zd-pill b{font-size:13px!important;font-weight:900!important;color:#ffd24a!important}
.zd-pill i{font-size:9px!important;font-weight:900!important;opacity:1!important;color:#ffd24a!important;letter-spacing:.04em!important}
.zd-pill.zd-rp b,.zd-pill.zd-stars b{color:#7dff3a!important}
.zd-pill.zd-al{border-color:#7dff3a!important}.zd-pill.zd-al b{color:#7dff3a!important;font-size:11px!important}
#zd-clock b{color:#fff!important}
/* pause: bright lime with the purple border and drop */
#zd-pause{right:max(10px,env(safe-area-inset-right))!important;top:calc(8px + env(safe-area-inset-top))!important;width:46px!important;height:46px!important;border-radius:12px!important;border:3px solid #5a2f80!important;background:#7dff3a!important;color:#5a2f80!important;box-shadow:0 0 10px #7dff3a88,0 4px 0 #3a1a5a!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#zd-pause:active{transform:translateY(2px)}
#zd-pause.on{background:#ffd24a!important;border-color:#5a2f80!important;color:#5a2f80!important}
#zd-pause svg{width:22px!important;height:22px!important}
/* compass: a gold-ringed dark disc under the pause button */
#zd-compass{left:auto!important;right:max(13px,env(safe-area-inset-right))!important;top:calc(62px + env(safe-area-inset-top))!important;width:40px!important;height:40px!important;border:2px solid #ffd24a!important;background:#0b1416c4!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#zd-compass text{fill:#fff!important;font-weight:900!important}#zd-compass text.n{fill:#ffd24a!important}
/* minimap: round, bottom-left, above the slim bar (it never takes touches, so the joystick still works under it) */
#zd-minimap{left:max(10px,env(safe-area-inset-left))!important;top:auto!important;bottom:calc(var(--zd-bar-h,40px) + 8px)!important;width:104px!important;height:104px!important;border-radius:50%!important;background:#0b1416c0!important;border:2px solid #ffffff55!important;box-shadow:none!important;box-sizing:border-box!important}
/* radio caption: dark pill, gold label, clear of the minimap */
#zd-radio{left:124px!important;right:8px!important;margin:0!important;width:auto!important;max-width:none!important;bottom:calc(var(--zd-bar-h,40px) + 8px)!important;background:#1a0f2ecc!important;border:2px solid #5a2f80!important;border-radius:10px!important;color:#fff!important;font:italic 800 12px/1.25 system-ui,-apple-system,"Segoe UI",sans-serif!important;padding:4px 9px!important}
#zd-radio b{color:#ffd24a!important;font-weight:900!important}
body.zd-flying #zd-radio{left:88px!important}
/* toast and side buttons */
#zd-toast{background:#1a0f2ecc!important;border:0!important;border-radius:10px!important;color:#ffd24a!important;font-weight:900!important;font-size:13px!important;text-shadow:0 1px 0 #5a2f80}
.zd-side-btn{width:38px!important;height:38px!important;border-radius:11px!important;border:3px solid #5a2f80!important;background:#ffd24a!important;color:#5a2f80!important;font-weight:900!important;box-shadow:0 0 8px #ffd24a88,0 3px 0 #3a1a5a!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.zd-side-btn:active{transform:translateY(2px)}
/* landmark stars */
.zd-tg{color:#ffd24a!important;font-weight:900!important;text-shadow:0 1px 0 #5a2f80,0 0 5px #000a!important}
.zd-tg .s,.zd-tg .a{color:#ffd24a!important;text-shadow:0 2px 0 #5a2f80,0 0 8px #ffd24a88!important}
.zd-tg.off .a{color:#7dff3a!important}
/* bottom bar: slim, Restart and Menu as chunky little buttons, centred; the left is left clear for the joystick */
#zd-bar{padding-bottom:calc(6px + env(safe-area-inset-bottom))!important;gap:4px!important}
#zd-bar .zd-dock{max-width:none!important;width:auto!important;justify-content:center!important;gap:8px!important}
#zd-bar .zd-dock .zd-btn{flex:0 0 auto!important;flex-direction:row!important;gap:5px!important;padding:6px 14px!important;min-width:84px!important;min-height:30px!important;border-radius:10px!important;font-size:12px!important;font-weight:900!important;letter-spacing:.04em!important;text-transform:uppercase!important;border:3px solid #5a2f80!important;color:#5a2f80!important;background:#ffd24a!important;box-shadow:0 0 8px #ffd24a88,0 3px 0 #3a1a5a!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#zd-bar .zd-dock .zd-btn svg{width:14px!important;height:14px!important}
#zd-bar .zd-dock #zd-restart{background:#7dff3a!important;box-shadow:0 0 8px #7dff3a88,0 3px 0 #3a1a5a!important}
#zd-bar .zd-dock .zd-btn:active{transform:translateY(2px)!important}
/* the end screen */
#zd-end{background:rgba(10,4,22,.82)!important;color:#fff!important;font-weight:800!important}
#zd-end .box{background:#1a0f2ef2!important;border:3px solid #5a2f80!important;border-radius:16px!important;box-shadow:0 0 22px #7dff3a33!important}
#zd-end h2{color:#7dff3a!important;font:900 28px/1 Impact,'Arial Black',sans-serif!important;letter-spacing:.04em!important;text-shadow:0 3px 0 #5a2f80!important}
#zd-end .stars{color:#ffd24a!important;text-shadow:0 2px 0 #5a2f80!important}
#zd-end .line{border-top-color:#ffffff22!important;font-weight:900!important}#zd-end .line b{color:#ffd24a!important}
#zd-end .score{color:#7dff3a!important;font-weight:900!important}
#zd-end .zd-btn{background:#7dff3a!important;color:#5a2f80!important;border:3px solid #5a2f80!important;border-radius:14px!important;font-weight:900!important;box-shadow:0 0 12px #7dff3a88,0 4px 0 #3a1a5a!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#zd-end #zd-other,#zd-end #zd-next{background:#ffd24a!important;box-shadow:0 0 12px #ffd24a88,0 4px 0 #3a1a5a!important}
#zd-end .zd-btn:active{transform:translateY(3px)}
@media (max-width:400px){.zd-pill b{font-size:12px!important}#zd-minimap{width:96px!important;height:96px!important}#zd-radio{left:114px!important}}
`;
let done = false;
export function tt2Hud() {
  if (done) return; done = true;
  const st = document.createElement('style'); st.id = 'tt2hud-css'; st.textContent = CSS;
  document.head.appendChild(st); // last in <head> so it also wins ties with the HUD's own sheets, which are added later by !important
}
