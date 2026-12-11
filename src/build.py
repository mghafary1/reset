import re
core=open('src/core.js').read()
core=re.sub(r'const MINS = \[.*?\]\];', 'const MINS = [["clean", "Stayed clean", "var(--rose)", "Every craving ridden out"], ["gym", "Gym", "var(--ember)", "6:00 AM"], ["cooked", "Cooked, no delivery", "var(--ochre)", ""], ["read", "Read", "var(--blue)", "A book, not the phone"], ["talk", "Talked to someone", "var(--plum)", ""]];', core, flags=re.S)
core=core.replace('const set = (t) => { status = t; const e = $("#sync"); if (e) e.textContent = t; };','const set = (t) => { status = t; document.querySelectorAll(".sync").forEach((e) => (e.textContent = t)); };')
core=core.replace("let S = blank();","let S = blank(), sel = null, view = \"home\", goSel = null;")
v=open('src/views.js').read()
v=v.replace('sel = ds.go; if (view === "home") { location.hash = "today"; setTimeout(() => { sel = ds.go; render(true); }, 0); } else render(true);','if (view === "home") { goSel = ds.go; location.hash = "today"; } else { sel = ds.go; render(true); }')
v=v.replace('view = V[h] ? h : "home"; sel = todayK();','view = V[h] ? h : "home"; sel = goSel || todayK(); goSel = null;')
assert 'goSel = ds.go' in v and 'goSel || todayK' in v and '.sync")' in core and 'var(--rose)", "Every' in core
out=open('src/head.html').read()+open('src/body.html').read()+'<script src="config.js"></script>\n<script src="vendor/supabase.js"></script>\n<script>\n{\n'+core+v+'}\n</script>\n</body>\n</html>\n'
open('index.html','w').write(out)
