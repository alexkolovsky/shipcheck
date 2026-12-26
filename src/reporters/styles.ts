export const styles = `
:root{--paper:#f8f6ee;--ink:#103e32;--line:#ced2c6;--muted:#53645d;--light:#efeee4;--accent:#aa3d15}
*{box-sizing:border-box}
body{background:var(--paper);color:var(--ink);font:16px/1.5 system-ui,sans-serif;margin:0}
main{max-width:1000px;margin:auto;padding:0 4% 60px;overflow-wrap:anywhere}
header,nav,article,.metrics,header div{display:flex;align-items:center}
header{gap:20px;padding:26px 0}
header div{font:bold 24px Arial;letter-spacing:-1px;gap:10px}
i{display:inline-block;width:24px;height:24px;transform:skew(-18deg);background:repeating-linear-gradient(90deg,currentColor 0 6px,transparent 6px 9px)}
small,b,.target,code,output,em{font:13px/1.55 ui-monospace,monospace}
header small,b,article small,em{text-transform:uppercase;letter-spacing:1.3px;font-size:12px}
small,footer{color:var(--muted)}
button,select{font:600 14px system-ui;color:inherit;background:transparent;padding:10px 14px;border:1px solid var(--line);cursor:pointer;border-radius:3px;margin-left:auto}
button:hover,select:hover,summary:hover,details[open]{background:var(--light)}
article{background:#103e32;color:#fffdf3;padding:38px 5%;justify-content:space-between;gap:18px}
article small{color:#ceded4}
h1,h2{font:normal clamp(36px,6vw,68px)/1.05 Georgia,serif;letter-spacing:-.05em;margin:14px 0}
span{color:#ff884b}
.target{color:#dee9de;font-size:14px}
aside{position:relative;width:155px;aspect-ratio:1;display:grid;align-content:center;text-align:center;flex:none}
aside strong{font:normal 56px/1.05 Georgia}
svg{width:100%;position:absolute;transform:rotate(-90deg);fill:none;stroke:#41685c;stroke-width:5}
circle+circle{stroke:#ff884b}
.metrics{border:1px solid var(--line);border-top:0;padding:20px 0;font-size:14px;font-weight:500}
.metrics div{flex:1;text-align:center}
.metrics div+div{border-left:1px dashed var(--line)}
.metrics strong{font:normal 34px/1 Georgia;vertical-align:middle;margin-right:6px}
.metrics div:first-child,.error b,em{color:var(--accent)}
nav{margin:36px 0 12px}
h2{font-size:36px}
output{vertical-align:middle;letter-spacing:0}
details{border-top:1px solid var(--line)}
summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:100px 1fr auto 18px;gap:12px;align-items:center;padding:18px 16px}
summary::-webkit-details-marker{display:none}
summary:after{content:'+';font:20px monospace}
details[open] summary:after{content:'−'}
b{font-weight:bold}
.warning b{color:#906014}
.info b{color:var(--muted)}
section{margin:0 5% 0 128px;padding-bottom:20px;font-size:15px}
p{margin:0 0 12px}
em{font-weight:bold;margin-right:6px}
code{display:block;border-left:2px solid #eb713e;padding:6px 10px;background:var(--paper);margin-bottom:12px}
footer{border-top:1px dashed var(--line);padding-top:20px;font-size:14px}
@media(prefers-color-scheme:dark){:root{--paper:#10241e;--ink:#f7f6ec;--light:#1f352e;--line:#405a51;--accent:#ff9865;--muted:#bccbc2;color-scheme:dark}.warning b{color:#eabe75}}
@media(max-width:680px){
header small{display:none}header{gap:4px}article{padding:24px 4%;gap:10px}aside{width:86px}aside strong{font-size:32px}aside small{font-size:10px}
h1{font-size:clamp(28px,7vw,42px)}.target{font-size:12px}.metrics strong{display:block;margin:0 0 6px;font-size:27px}.metrics{font-size:12px}
summary{grid-template-columns:1fr auto 15px;gap:5px;padding:14px 10px}
summary strong{grid-column:1/4;grid-row:2}section{margin:0 10px}nav{margin:18px 0 8px}h2{font-size:28px}select{max-width:54%}}
@media print{*{background:white!important;color:black!important}nav select,button,svg{display:none}article,main{padding:0}details{break-inside:avoid}summary:after{content:''}summary{padding:8px 0}section{padding-bottom:8px}}
`;
