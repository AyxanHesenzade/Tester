# base.apk içində app-state.js-in əvvəlinə 3 ulduz kodu əlavə edir, köhnə imzanı silir
import zipfile, sys
src, dst = sys.argv[1], sys.argv[2]
# Xal = hədəf xətt*100 + istifadə olunan gediş*20 (orta fiqur ~4 blok*5).
# Gediş limitin 50-62%-i (3 ulduza uyğun) — real oyunçu nəticəsinə oxşar orta xal.
INJECT = (b'/* 3 ulduz + orta xal patch */(function(){try{var s={},p={},b=0;'
          b'for(var i=1;i<=100;i++){var boss=i%10===0;var t=1+Math.floor((i-1)/4)+(boss?1:0);'
          b'var m=Math.max(t+6,13+Math.ceil(t*2.25)-Math.floor(i/25)-(boss?2:0));'
          b'var u=Math.round(m*(0.5+(i%5)*0.03));var sc=t*100+u*20;'
          b's[i]=3;p[i]=sc;if(sc>b)b=sc;}'
          b'localStorage.setItem("blockMakerLevelStars",JSON.stringify(s));'
          b'localStorage.setItem("blockMakerLevelScores",JSON.stringify(p));'
          b'localStorage.setItem("blockMakerBestScore",String(b));'
          b'localStorage.setItem("blockMakerUnlockedLevel","100");}catch(e){}})();\n')
with zipfile.ZipFile(src) as zi, zipfile.ZipFile(dst, "w") as zo:
    for it in zi.infolist():
        n = it.filename
        if n.startswith("META-INF/") and n.upper().endswith((".SF", ".RSA", ".EC", ".DSA", "MANIFEST.MF")):
            continue
        data = zi.read(n)
        if n == "assets/www/js/app-state.js":
            data = INJECT + data
            print("patched", n)
        zo.writestr(it, data, compress_type=it.compress_type)
