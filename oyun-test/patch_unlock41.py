# Bir dəfəlik: 1-39 real nəticələri bərpa edir + Level 41-i açır. Sonra heç nəyə toxunmur.
import zipfile, sys, json
src, dst, prog = sys.argv[1], sys.argv[2], sys.argv[3]
p = json.load(open(prog, encoding="utf8"))
p["stars"]["1"] = 3; p["scores"]["1"] = 145   # Level 1 bot ilə əl ilə oynanıb
best = max(p["scores"].values())
js = ('/* bir dəfəlik bərpa + 41 açılışı */(function(){try{var L=localStorage;'
      'if(L.getItem("bmUnlock41Done"))return;'
      'L.setItem("blockMakerLevelStars",' + json.dumps(json.dumps(p["stars"])) + ');'
      'L.setItem("blockMakerLevelScores",' + json.dumps(json.dumps(p["scores"])) + ');'
      'L.setItem("blockMakerBestScore","' + str(best) + '");'
      'L.setItem("blockMakerUnlockedLevel","41");'
      'L.setItem("bmUnlock41Done","1");}catch(e){}})();\n').encode()
with zipfile.ZipFile(src) as zi, zipfile.ZipFile(dst, "w") as zo:
    for it in zi.infolist():
        n = it.filename
        if n.startswith("META-INF/") and n.upper().endswith((".SF", ".RSA", ".EC", ".DSA", "MANIFEST.MF")):
            continue
        data = zi.read(n)
        if n == "assets/www/js/app-state.js":
            data = js + data
        zo.writestr(it, data, compress_type=it.compress_type)
print("ok, best", best)
