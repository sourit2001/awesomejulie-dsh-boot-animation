// Settings row styles — follow DSH's --dsw-* semantic tokens so it matches the native rows.
export const CSS = `.fsb_row{border-bottom:1px solid var(--dsw-alias-border-l2,#e5e7eb);align-items:center;gap:12px;padding:16px 0;display:flex;flex-wrap:wrap}
.fsb_text{flex-direction:column;flex:1;gap:4px;min-width:220px;padding-right:24px;display:flex}
.fsb_title{color:var(--dsw-alias-label-primary,#111);font-size:14px;font-weight:400;line-height:22px}
.fsb_desc{color:var(--dsw-alias-label-tertiary,#888);font-size:12px;line-height:18px}
.fsb_status{color:var(--dsw-alias-label-secondary,#666);font-size:12px;line-height:18px}
.fsb_status.fsb_on{color:var(--dsw-alias-label-primary,#111)}
.fsb_btns{display:flex;gap:8px;flex-wrap:wrap}
.fsb_btn{background:var(--dsw-alias-bg-module-platform,#f3f4f6);height:36px;font:inherit;color:var(--dsw-alias-label-primary,#111);cursor:pointer;border:none;border-radius:18px;align-items:center;padding:0 14px;font-size:14px;line-height:22px;display:inline-flex}
.fsb_btn:hover{background:var(--dsw-alias-interactive-bg-hover,#e5e7eb)}
.fsb_link{flex-basis:100%;display:flex;gap:8px;margin-top:4px}
.fsb_input{flex:1;min-width:0;height:36px;border-radius:18px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:transparent;color:var(--dsw-alias-label-primary,#111);padding:0 14px;font:inherit;font-size:14px;outline:none}
.fsb_input:focus{border-color:var(--dsw-alias-label-tertiary,#888)}
.fsb_ghost{background:transparent;box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2,#e5e7eb)}
.fsb_url{display:flex;gap:8px;margin-top:8px;max-width:520px}
.fsb_input{flex:1;min-width:0;height:36px;border-radius:18px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:transparent;color:var(--dsw-alias-label-primary,#111);padding:0 14px;font:inherit;font-size:13px;outline:none}
.fsb_input:focus{border-color:var(--dsw-alias-label-tertiary,#888)}
.fsb_btn:disabled{opacity:.45;cursor:default}`
