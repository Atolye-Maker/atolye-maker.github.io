"use strict";
/* ═════════ Küp Dünyası: dersler (1.–4. sınıf × 12 ders × 10 bölüm) ═════════
 * Bu dosya hem platformda (build.py gömer: Görev ve Rozet ekranları) hem oyunda (kup3d.html yükler) kullanılır.
 * Bir ders 40 dakikadır: Görev ~5 dk + 10 bölüm × ~3 dk + Rozet ~5 dk (1. sınıfta 14 bölüm × ~2 dk).
 * Sarmal: 2. sınıfın 1–2. dersleri 1. sınıfı, 3. sınıfın 1–2. dersleri 2. sınıfı, 4. sınıfın 1–2. dersleri 3. sınıfı tekrar eder.
 * 1. sınıf okuma bilmeden yapılır: hikâye simgelerle (s), yönerge yok, bloklar yalnızca simge.
 *
 * Bölüm rotası (lv): harita rotadan çıkar. 1. sınıfta U/D/L/R ekrana göre (yukarı/aşağı/sola/sağa) N kare;
 * 2.–4. sınıfta F N = baktığı yöne N kare, R/L = sağa/sola dön, T = arkasına dön.
 * "J" = önünde atlanacak engel (zıpla: iki kare öne iner; 1. sınıfta son yürüdüğü yöne), "C" = bulunduğu karede yakalanacak kelebek,
 * "Q" = bulunduğu karede sulanacak solgun çiçek (1. sınıf, sula), alt = başlangıçtan hedefe ikinci yol (iki yoldan biri seçilir),
 * "*" = bulunduğu karede toplanacak eşya, "P" = bulunduğu karede dikme/koyma yeri, "M" = önünde maden, "B" = önünde su.
 * Rota her zaman bir hareketle biter (son kare hedeftir).
 * Örnek çözüm (sol): "lin" = rotadan düz kod, "loop" = düz kodun tekrarla ile kısaltılmışı, ya da yazılmış kod
 * ("until(ifwater(bridge) F)"). Bölüm nesnesi {r, sol, pre}: pre = hazır (hatalı) kod (böcek ayıklama dersleri). */
const K3_GRADES = {
  1: { title: "Elma Bahçesi", hero: "abs", cam: "top", goal: "sepet", item: ["🍎", "elma", "elmayı"], plant: ["🌱", "fidan dik"], catch: ["🦋", "kelebek", "kelebeği"], hop: "kütük" },
  2: { title: "Madenci", hero: "rel", cam: "top", goal: "vagon", item: ["🪙", "altın", "altını"], plant: ["🔥", "meşale koy"], catch: ["🦋", "ateş böceği", "ateş böceğini"], hop: "kaya" },
  3: { title: "Köprü Ustası", hero: "rel", cam: "top", goal: "kulube", item: ["❄️", "kristal", "kristali"], plant: ["⛄", "kardan adam yap"], catch: ["🦋", "kar kelebeği", "kar kelebeğini"], hop: "kar yığını" },
  4: { title: "Mağara Kaşifi", hero: "rel", cam: "top", goal: "sandik", item: ["💎", "mücevher", "mücevheri"], plant: ["🚩", "bayrak dik"], catch: ["🦋", "çöl kelebeği", "çöl kelebeğini"], hop: "kaya" },
};
/* bloklar: [simge, ad, ne yapar]; topla/dik sınıfa göre adlanır */
function K3_BL(g) {
  const G = K3_GRADES[g] ?? K3_GRADES[1], it = G.item, pl = G.plant;
  return {
    U: ["⬆", "ileri git", "İleriye, senden uzağa doğru bir kare gider."], D: ["⬇", "geri git", "Geriye, sana doğru bir kare gelir."],
    L: ["⬅", "sola git", "Sola doğru bir kare gider."], R: ["➡", "sağa git", "Sağa doğru bir kare gider."],
    FW: ["⬆", "ileri git", "Baktığı yöne bir kare yürür."], BK: ["⬇", "geri git", "Arkasına döner ve bir kare yürür."],
    LG: ["↰", "sola git", "Kendi soluna döner ve bir kare yürür."], RG: ["↱", "sağa git", "Kendi sağına döner ve bir kare yürür."],
    F: ["👣", "ileri git", "Baktığı yöne bir kare yürür."], TL: ["↺", "sola dön", "Yerinde sola döner, yürümez."], TR: ["↻", "sağa dön", "Yerinde sağa döner, yürümez."],
    col: ["✋", "topla", `Bulunduğu karedeki ${it[2]} alır.`],
    plant: [pl[0], pl[1], "Bulunduğu karedeki işaretli yere yapar."],
    mine: ["⛏", "kaz", "Önündeki maden bloğunu kazar."], bridge: ["🌉", "köprü kur", "Önündeki suya köprü kurar."],
    jump: ["🦘", "zıpla", `Önündeki ${G.hop ?? "engel"} üstünden atlar, ötesindeki kareye iner.`], net: ["🥅", "yakala", `Bulunduğu karedeki ${(G.catch ?? ["", "kelebek", "kelebeği"])[2]} yakalar.`],
    water: ["💧", "sula", "Bulunduğu karedeki solgun çiçeği sular; çiçek açar."],
    rep: ["🔁", "tekrarla", "İçindeki blokları yazılan sayı kadar yineler."], until: ["♾", "hedefe kadar tekrarla", "Hedefe varana kadar içindekileri yineler."],
    ifwater: ["❓🌊", "önünde su varsa", "Önünde su varsa içindekileri yapar."], ifore: ["❓⛏", "önünde maden varsa", "Önünde maden varsa içindekileri yapar."],
    ifitem: [`❓${it[0]}`, `burada ${it[1]} varsa`, `Bulunduğu karede ${it[1]} varsa içindekileri yapar.`], ifwall: ["❓🧱", "önüm kapalıysa", "Önü kapalıysa (yol yoksa) içindekileri yapar."],
  };
}
const K3_C_OPS = ["rep", "until", "ifwater", "ifore", "ifitem", "ifwall"];
const k3L = (t, pal, sol, lv, s, f, i) => ({ t, pal, sol, lv, s, f, i });
const UNTIL_R = "until(ifwall(TR) F)", UNTIL_L = "until(ifwall(TL) F)";
const K3_LESSONS = {
  /* ───── 1. sınıf: okuma gerektirmez (simgeler) ───── */
  1: [
    k3L("İleri ve Geri", ["U", "D", "jump"], "lin", ["U2", "U3", "D2", "D3", "U4", "D4"], "⬆ ⬇ ➜ 🧺", "", ["Her blok bir kare.", "Bloklar sırayla çalışır."]),
    k3L("Sağa ve Sola", ["L", "R", "jump"], "lin", ["R2", "R3", "L2", "L3", "R4", "L4"], "⬅ ➡ ➜ 🧺", "", ["Sağa ve sola gidebilirim.", "Kaç kare? Say, sonra diz."]),
    k3L("Tekrarla", ["U", "D", "L", "R", "jump", "rep"], "loop", ["U3", "R4", "U5", "L3", "R3 U3", "U4 R4"], "🔁 ⬆⬆⬆ ➜ 🧺", "", ["Aynı blok çoksa tekrarla.", "Sayıyı değiştir: kaç kez?"]),
    k3L("Dört Yön", ["U", "D", "L", "R", "jump", "rep"], "loop", ["U2 R2", "R2 U2", "U3 L3", "L2 D2", "R3 D2 R1", "U1 R3 U2"], "⬆ ⬇ ⬅ ➡ ➜ 🧺", "", ["Yol döner, ben de dönerim.", "Önce yolu parmağımla izlerim."]),
    k3L("Elma Topla", ["U", "D", "L", "R", "col", "jump", "rep"], "loop", ["U2 * U1", "R2 * U1", "U1 * R2 * R1", "R1 * U2 * R1", "L2 * U2 * U1", "U1 * R1 * R1 * U1"], "✋ 🍎 ➜ 🧺", "", ["Elmanın üstündeyken topla.", "Bütün elmalar sepete."]),
    k3L("Zıpla", ["U", "D", "L", "R", "jump", "rep"], "loop", ["U1 J U1", "R1 J R1", "U2 J U1", "R1 J R2", "U1 J U1 R2", "L2 J L1"], "🦘 🪵 ➜ 🧺", "", ["Engelin üstünden zıplarım.", "Zıpla, engelin ötesine iner."]),
    k3L("Elmalı Patika", ["U", "D", "L", "R", "col", "jump", "rep"], "loop", ["R2 * U2 R1 * U1", "U2 * L2 U1 * L1", "R1 U2 * R2 D1 * R1", "L1 * U1 L1 * U1 L1 * U1", "U3 * R3 * R1", "R2 U1 * R1 U2 * U1"], "🍎 🍎 ✋ ➜ 🧺", "", ["Önce yolu izle, sonra kodla.", "Hiçbir elmayı atlama."]),
    k3L("Kelebek Yakala", ["U", "D", "L", "R", "col", "net", "jump", "rep"], "loop", ["U2 C U1", "R2 C R1", "U1 C R2 * R1", "R1 * U2 C U1", "U1 C U1 C U1 C U1", "R2 C U2 * U1"], "🥅 🦋 ➜ 🧺", "", ["Kelebeği yakala ile tutarım.", "Elmayı topla, kelebeği yakala."]),
    k3L("Böceği Bul", ["U", "D", "L", "R", "col", "jump", "net"], "lin", [
      { r: "U2 R2", pre: "U U L L" }, { r: "R3 U1", pre: "R R U" }, { r: "U1 * R2", pre: "U R R" },
      { r: "L2 U2 * U1", pre: "L L D D col U" }, { r: "R1 U2 R1 * R1", pre: "R U R col R" }, { r: "U2 * L2 * L1", pre: "U U col L col L" }],
      "🐞 ➜ 🔧 ➜ 🧺", "", ["Kod yanlışsa bir bloğu değiştir.", "Çalıştır, izle, düzelt."]),
    k3L("Fidan Dik", ["U", "D", "L", "R", "plant", "water", "rep"], "loop", ["U2 P U1", "R2 P U1", "U1 P R2 P R1", "R1 P U1 P R1 P R1", "L2 P U2 P U1", "U2 P R2 P R1"], "🌱 💧 ➜ 🌸 ➜ 🧺", "", ["Toprağın üstündeyken fidan dik.", "Solgun çiçeği sula, çiçek açar."]),
    k3L("Bahçe İşleri", ["U", "D", "L", "R", "col", "plant", "water", "jump", "net", "rep"], "loop", ["U1 * R2 P R1", "R2 P U2 * U1", "U1 * U1 P R1 * R1", "L1 P U2 * R2 P R1", "R1 * R1 P U2 * U1", "U2 P L2 * U1 P U1"], "🍎 🌱 ➜ 🧺", "", ["Elmayı topla, fidanı dik.", "Her işin bir bloğu var."]),
    k3L("Büyük Bahçe", ["U", "D", "L", "R", "col", "plant", "water", "jump", "net", "rep"], "loop", ["U2 * R2 P R1", "R1 U1 R1 U1 * R2 P R1", "U1 * U1 * U1 * R2 P R1", "L2 P U2 * R3", "R2 U2 * L1 U1 P U1", "U1 R1 * U1 R1 * U1 R1 P R1"], "🍎 🌱 🔁 ➜ 🧺", "", ["Bütün bloklarımı kullanırım.", "Kısa kod, kolay okunur."]),
  ],
  /* ───── 2. sınıf: karaktere göre ileri git + sola/sağa dön, kazma, tekrarla ───── */
  2: [
    k3L("Tekrar: İleri Git ve Topla", ["F", "col"], "lin", ["F2", "F3 * F1", "F1 * F2", "F2 * F2 * F1", "F4 * F1", "F1 * F1 * F1 * F1"],
      "Önceki modülde elma topladın; şimdi madendesin! Altınları topla ve maden vagonuna ulaş.", "İleri git: Madenci baktığı yöne bir kare yürür.", ["İleri, Madencinin baktığı yöndür.", "Altının üstündeyken topla."]),
    k3L("Sağa ve Sola Dön", ["F", "TR", "TL"], "lin", ["F1 R F1", "F2 L F1", "F1 R F2", "F1 L F1 R F1", "F2 R F1 R F1", "F1 L F2 L F1"],
      "Maden tünelleri kıvrılıyor! Madenciyi dönemeçlerden geçir.", "Sağa / sola dön: Madenci yerinde döner, yürümez. Sonra ileri git ile yürür.", ["Dönmek yürümek değildir.", "Önce dön, sonra ileri git."]),
    k3L("Tekrarla", ["F", "TR", "TL", "rep"], "loop", ["F4", "F3 L F3 R F2", "F3 R F3", "F2 L F4", "F2 R F2 R F2", "F3 R F2 L F3"],
      "Uzun bir tünel! Aynı bloğu tek tek koymak yerine tekrarla kullan.", "Tekrarla: içindeki blokları yazılan sayı kadar yineler.", ["Aynı blok art arda ise tekrarla.", "Sayıyı yolun uzunluğuna göre yaz."]),
    k3L("Geri Dön", ["F", "TR", "TL", "col", "rep"], "loop", ["F2 * T F1 R F1", "F3 * T F1 L F1", "F1 R F2 * T F1 L F1", "F2 * T F1 L F2", "F1 L F2 * T F1 R F1", "F2 * T F1 R F2"],
      "Altın tünelin dibinde! Topla, sonra geri dön ve yoluna devam et.", "Arkana dönmek için iki kez sağa dön, sonra ileri git.", ["Çıkmaz yoldan geri dönülür.", "İki sağa dönüş = arkana dönüş."]),
    k3L("Kaz", ["F", "TR", "TL", "mine", "col", "rep"], "loop", ["F1 M F2", "M F2", "F2 M F1 F1", "F1 M F1 R F1", "M F1 L F1 M F2", "F1 M F1 M F2"],
      "Yolu maden blokları kapatıyor! Önündeki madeni kaz, sonra ilerle.", "Kaz: Madenci önündeki maden bloğunu kazar. Kazmadan ilerleyemez.", ["Önce kaz, sonra ilerle.", "Kaz, önündeki bloğa bakar."]),
    k3L("Kaz ve İlerle Döngüsü", ["F", "TR", "TL", "mine", "col", "rep"], "loop", ["M F1 M F1 M F1 F1", "F1 M F1 M F1 M F2", "M F1 M F1 R M F1 M F2", "M F2 L M F2 L M F2", "F1 M F1 M F2", "M F2 * M F2 * M F2 * F1"],
      "Art arda maden blokları! 'Kaz, ilerle' parçasını döngüye koy.", "Tekrarla içine birden çok blok konabilir: kaz, ileri git.", ["Döngünün içi bir parça gibi yinelenir.", "Örüntüyü bul, döngüye koy."]),
    k3L("Zıpla", ["F", "TR", "TL", "jump", "rep"], "loop", ["F1 J F1", "F2 J F2", "J F1 R F2", "F1 J F1 J F1", "F2 L J F2", "F1 J F2 J F1"],
      "Raylara kayalar düşmüş! Kayanın üstünden zıpla, vagona ulaş.", "Zıpla: Madenci önündeki kayanın üstünden atlar, kayanın ötesindeki kareye iner.", ["Kayaya yürünmez: zıpla.", "Zıpla iki kare öne götürür."]),
    k3L("Ateş Böceği Yakala", ["F", "TR", "TL", "mine", "col", "net", "rep"], "loop", ["F2 C F1", "F1 C F2 * F1", "F1 C F2 C F1", "F2 * R F1 C F1", "F1 C F1 C F1 C F1", "M F2 C F2"],
      "Karanlık tünelde ateş böcekleri uçuşuyor! Hepsini yakala, vagona götür.", "Yakala: Madenci bulunduğu karedeki ateş böceğini yakalar. Topla altın içindir, yakala ateş böceği için.", ["Her işin kendi bloğu var.", "Yakala, bulunduğun kareye bakar."]),
    k3L("Merdiven Tüneller", ["F", "TR", "TL", "rep"], "loop", ["F1 R F1 L F1 R F1 L F1", "F1 L F1 R F1 L F1 R F1", "F2 R F1 L F2 R F1 L F2", "F1 R F1 L F1 R F1 L F1 R F1", "F2 L F2 R F2 L F2", "F1 R F2 L F1 R F2 L F1"],
      "Tünel merdiven gibi iniyor: sağa, sola, sağa, sola…", "Sağa dön, ileri git, sola dön, ileri git yineleniyorsa onu döngüye koy.", ["Dönüşler de yinelenebilir.", "Merdiven bir örüntüdür."]),
    k3L("Meşale Koy", ["F", "TR", "TL", "plant", "rep"], "loop", ["F2 P F2 P F1", "F1 P F1 P F1 P F1", "F2 P R F2 P F1", "F1 P F2 P F2 P F1", "F1 P L F1 P F1", "F3 P F3 P F1"],
      "Tünel karanlık! İşaretli yerlere meşale koy, yol aydınlansın.", "Meşale koy: Madenci bulunduğu işaretli kareye meşale koyar.", ["Her işaretli yere bir meşale.", "Örüntü varsa tekrarla."]),
    k3L("Böceği Bul", ["F", "TR", "TL", "mine", "col", "rep"], "lin", [
      { r: "F2 R F1", pre: "F F TL F" }, { r: "F1 M F2", pre: "F F F" }, { r: "F2 * F1", pre: "F col F F" },
      { r: "F1 L F2", pre: "F TL F F F F" }, { r: "M F1 M F2", pre: "rep2(mine F) F F" }, { r: "F2 * T F1 L F1", pre: "F F col F TL F" }],
      "Madencinin kodunda böcek var! Çalıştır, nerede şaştığını bul, düzelt.", "Kod hazır ama yanlış. Hatalı bloğu bul: sil, değiştir ya da ekle.", ["Önce çalıştır ve izle.", "Tek değişiklik yap, yeniden dene."]),
    k3L("Final: Maden Ustası", ["F", "TR", "TL", "mine", "col", "plant", "jump", "net", "rep"], "loop", ["F1 M F2 * R F2 P F1", "M F1 M F2 * L F1 R F1", "F2 * T F1 L F1 M F2", "F1 P F1 P F1 P R F1 M F2", "F1 R F1 L F1 * M F2", "M F2 * M F2 * M F2 * F1"],
      "Final! Maden ustası olma zamanı: bu yıl öğrendiğin her şeyle vagona ulaş.", "Planla: önce yolu izle, sonra kodla, sonra dene.", ["Planla, kodla, dene.", "Hata olursa düzelt."]),
  ],
  /* ───── 3. sınıf: dönme, köprü, hedefe kadar tekrarla, koşullar ───── */
  3: [
    k3L("Tekrar: İleri Git ve Dön", ["F", "TL", "TR", "col", "jump", "net"], "lin", ["F2 R F2", "F1 * F1 L F2", "F2 R F1 R F1", "F1 J F1 R F2", "F3 * T F1 L F2", "F1 C F1 R F1 L F1"],
      "Önceki modülde Madenci de dönüp ileri gidiyordu. Karlı vadide aynı blokları hatırla!", "Sola dön / sağa dön: karakter yerinde döner, yürümez. Yerdeki sarı ok baktığı yönü gösterir.", ["Dönmek yürümek değildir.", "Önce dön, sonra ileri git."]),
    k3L("Tekrar: Tekrarla", ["F", "TL", "TR", "col", "net", "rep"], "loop", ["F2 C F2 C F1", "F3 R F3", "F2 R F2 R F2", "F1 L F1 R F1 L F1 R F1", "F1 * F1 * F1 * R F2", "F2 L F2 L F2"],
      "Karlı vadide uzun yollar var. Tekrarla bloğunu hatırla!", "Yinelenen blokları tekrarla içine koy; dönüşler de içine girebilir.", ["Örüntü bul, döngüye koy.", "Kısa kod, az hata."]),
    k3L("Köprü Kur", ["F", "TL", "TR", "bridge", "col", "jump"], "lin", ["F1 B F2", "B F2 R F2", "F1 B F1 R F1 * F1", "F2 * T F1 L B F2", "F1 B F2 J F1", "B F2 L F1 B F2"],
      "Donmuş dereler yolu kesiyor! Önünde su varsa köprü kur, sonra geç.", "Köprü kur: karakter önündeki suya köprü kurar.", ["Suya basılmaz: önce köprü.", "Köprü önündeki kareye kurulur."]),
    k3L("Köprülü Döngü", ["F", "TL", "TR", "bridge", "col", "net", "rep"], "loop", ["B F2 R B F2 R B F2", "B F2 L B F2 L B F2 R F1", "B F1 R F1 B F1 R F1 B F1 R F1", "F2 B F2 B F2", "F1 * B F2 * B F2", "F1 B F1 B F1 B F1 B F2"],
      "Art arda dereler! Köprü kur, ilerle parçasını döngüye koy.", "Tekrarla içine köprü kur ve ileri git birlikte girer.", ["Köprü + ilerle bir örüntüdür.", "Kaç dere var? O kadar tekrarla."]),
    k3L("Hedefe Kadar Tekrarla", ["F", "TL", "TR", "rep", "until"], "until(F)", ["F4", "F6", "F8", "F5", { r: "R F1 L F1 R F1 L F1 R F1 L F1 R F1 L F1", sol: "until(TR F TL F)" }, "F7"],
      "Kar kulübesi uzakta ama kaç adım? Saymadan git: hedefe kadar tekrarla!", "Hedefe kadar tekrarla: karakter hedefe varana kadar içindekileri yineler.", ["Adımları saymak gerekmez.", "Aynı kod her uzunlukta çalışır."]),
    k3L("Önünde Su Varsa", ["F", "TL", "TR", "bridge", "rep", "until", "ifwater"], "until(ifwater(bridge) F)", ["F1 B F2", "F2 B F1 B F2", "B F3 B F2", "F1 B F1 B F1 B F2", "F3 B F3", { r: "F1 B F2 R B F2", seg: "ifwater(bridge) F" }],
      "Dereler nerede çıkacak bilinmiyor! Karakter her adımda önüne baksın.", "Önünde su varsa: koşul doğruysa içindekini yapar, değilse geçer. Döngünün içine koy.", ["Koşul bir sorudur: önümde su var mı?", "Döngü her adımda yeniden sorar."]),
    k3L("Kristal Varsa Topla", ["F", "TL", "TR", "col", "rep", "until", "ifitem"], "until(F ifitem(col))", ["F2 * F2", "F1 * F1 * F2", "F3 * F1 * F1", "F1 * F3 * F1", "F2 * F1 * F1 * F1", "F1 * F1 * F1 * F1 * F1"],
      "Buz kristalleri yolun rastgele yerlerinde! Üstüne gelince topla.", "Burada kristal varsa: bulunduğu karede kristal varsa toplar.", ["Topla, bulunduğun kareye bakar.", "Koşul her karede sorulur."]),
    k3L("Kardan Adam Yap", ["F", "TL", "TR", "plant", "jump", "rep"], "loop", ["F1 P F1 P F1 P F1", "F2 P F2 P F2", "F1 P F1 P F1 P F1 P F1", "F1 P R F1 P R F1", "F2 P L F2 P F1", "F2 P F2 P F2 P F1"],
      "Vadiye kardan adamlar diz! İşaretli yerlerde kardan adam yap.", "Kardan adam yap: bulunduğu işaretli karede kardan adam yapar.", ["Eşit aralık = döngü.", "Döngünün içi: ilerle, yap."]),
    k3L("Önüm Kapalıysa Dön", ["F", "TL", "TR", "until", "ifwall"], "lin", [
      { r: "F3 R F2", sol: UNTIL_R }, { r: "F2 R F2 R F2", sol: UNTIL_R }, { r: "F1 R F2 R F2 R F1", sol: UNTIL_R },
      { r: "F3 L F2", sol: UNTIL_L }, { r: "F2 L F3 L F2", sol: UNTIL_L }, { r: "F1 L F3 L F1", sol: UNTIL_L }],
      "Kıvrımlı vadi yolu! Önü kapanınca dönen bir kod yaz; her yolda çalışsın.", "Önüm kapalıysa: önünde yol yoksa içindekini yapar (sağa ya da sola dön).", ["Duvarı gör, dön.", "Bir kural, birçok yol."]),
    k3L("Böceği Bul", ["F", "TL", "TR", "bridge", "col", "rep", "until", "ifwater", "ifitem", "ifwall"], "lin", [
      { r: "F2 R F2", pre: "F F TL F F" }, { r: "F1 B F2", pre: "F F bridge F" }, { r: "F4", pre: "rep3(F)" },
      { r: "F2 B F2", pre: "until(F)", sol: "until(ifwater(bridge) F)" }, { r: "F1 * F1 * F1", pre: "until(F col)", sol: "until(F ifitem(col))" }, { r: "F2 L F2", pre: "until(ifwall(TR) F)", sol: UNTIL_L }],
      "Köprü Ustasının kodunda böcekler var! Bul ve düzelt.", "Kod hazır ama yanlış. Çalıştır, nerede şaştığını izle, düzelt.", ["Hata bulmak da kodlamadır.", "Tek değişiklik yap, yeniden dene."]),
    k3L("İki Koşul", ["F", "TL", "TR", "bridge", "col", "rep", "until", "ifwater", "ifitem"], "until(ifwater(bridge) F ifitem(col))", ["F1 * B F2", "B F2 * F1 B F2", "F2 * F1 B F2", "F1 * F1 * B F2", "B F2 * B F2", "F1 B F2 * F1"],
      "Hem dereler hem kristaller! Karakter her adımda iki şeye baksın.", "Döngünün içine iki koşul koy: önünde su varsa köprü, burada kristal varsa topla.", ["Bir döngüde iki soru sorulabilir.", "Koşullar sırayla sorulur."]),
    k3L("Final: Vadi Kaşifi", ["F", "TL", "TR", "bridge", "col", "until", "ifwater", "ifitem", "ifwall"], "until(ifwall(TR) ifwater(bridge) F ifitem(col))", ["F2 * R F1 B F2", "F1 B F2 R F2 * F1", "F3 R F1 * F1 R F2", "B F2 * F1 R F3", "F1 * F1 B F2 R F2", "F2 R F2 * R F1 B F2"],
      "Final! Kıvrımlı, dereli, kristalli vadide tek bir akıllı kodla kulübeye ulaş.", "Döngüye üç koşul: önüm kapalıysa dön, önünde su varsa köprü, burada kristal varsa topla.", ["Akıllı kod her yolda çalışır.", "Planla, dene, düzelt."]),
  ],
  /* ───── 4. sınıf: birden çok koşul, iç içe döngü, labirent ───── */
  4: [
    k3L("Tekrar: Önünde Su Varsa", ["F", "TL", "TR", "bridge", "rep", "until", "ifwater"], "until(ifwater(bridge) F)", ["F1 B F2", { r: "B F2 R B F2", seg: "ifwater(bridge) F" }, "F2 B F1 B F2", { r: "F1 B F1 L F2 B F1", seg: "ifwater(bridge) F" }, "F3 B F2", { r: "B F1 R F1 B F2 R F1", seg: "ifwater(bridge) F" }],
      "Önceki modülde Köprü Ustası dereleri geçiyordu. Kanyonda da sular var: hatırla!", "Hedefe kadar tekrarla içinde 'önünde su varsa köprü kur', sonra ileri git.", ["Koşul döngü içinde her adımda sorulur.", "Aynı kod her kanyonda çalışır."]),
    k3L("Tekrar: Önüm Kapalıysa", ["F", "TL", "TR", "until", "ifwall"], "lin", [
      { r: "F3 R F3", sol: UNTIL_R }, { r: "F2 R F2 R F3", sol: UNTIL_R }, { r: "F3 L F2", sol: UNTIL_L },
      { r: "F2 L F2 L F2", sol: UNTIL_L }, { r: "F1 R F3 R F1", sol: UNTIL_R }, { r: "F4 L F1 L F2", sol: UNTIL_L }],
      "Kanyon yolları kıvrılıyor. Önü kapanınca dönen kodu hatırla!", "Önüm kapalıysa dön, sonra ileri git; hepsi hedefe kadar tekrarla içinde.", ["Kural: duvar varsa dön.", "Hangi yöne döneceğini yola bakarak seç."]),
    k3L("Önünde Maden Varsa", ["F", "TL", "TR", "mine", "rep", "until", "ifore"], "until(ifore(mine) F)", ["F1 M F2", { r: "M F2 R M F2", seg: "ifore(mine) F" }, "F2 M F1 M F2", "M F1 M F1 M F2", { r: "F1 M F2 L F2 M F1", seg: "ifore(mine) F" }, "F1 M F3 M F2"],
      "Altın damarları yolu kesiyor! Önünde maden varsa kaz.", "Önünde maden varsa: koşul doğruysa kazar. Döngünün içine koy.", ["Kazmadan önce bak.", "Koşul gereksiz kazmayı önler."]),
    k3L("İki Koşul: Maden ve Su", ["F", "TL", "TR", "mine", "bridge", "rep", "until", "ifore", "ifwater"], "until(ifore(mine) ifwater(bridge) F)", ["F1 M F2 B F2", { r: "B F2 R M F2", seg: "ifore(mine) ifwater(bridge) F" }, "M F1 B F2 M F2", "F2 B F1 M F2", { r: "M F2 L B F2 M F2", seg: "ifore(mine) ifwater(bridge) F" }, "B F1 M F1 B F2"],
      "Kanyonda hem maden hem su! Karakter her adımda ikisine de baksın.", "Bir döngüde iki koşul: maden varsa kaz, su varsa köprü kur, sonra ilerle.", ["İki soru, iki eylem.", "Sıra önemlidir: önce bak, sonra yürü."]),
    k3L("Mücevher Avı", ["F", "TL", "TR", "mine", "col", "rep", "until", "ifore", "ifitem"], "until(ifore(mine) F ifitem(col))", ["F1 * M F2", "M F2 * F1", "F2 * F1 M F2", { r: "M F2 * R M F2", seg: "ifore(mine) F ifitem(col)" }, "F1 * F1 * M F2", "M F2 * F1 * F1"],
      "Mücevherler kayaların arkasında! Kaz, ilerle, mücevher varsa topla.", "Kaz önüne, topla bulunduğun kareye bakar: koşulları doğru yere koy.", ["Önce yolu aç, sonra topla.", "Koşulun yeri sonucu değiştirir."]),
    k3L("İç İçe Döngü", ["F", "TL", "TR", "mine", "col", "rep"], "lin", [
      { r: "F2 R F2 R F2", sol: "rep3(rep2(F) TR)" }, { r: "F3 L F3 L F3", sol: "rep3(rep3(F) TL)" },
      { r: "F2 L F2 R F2 L F2 R F2", sol: "rep2(rep2(F) TL rep2(F) TR) rep2(F)" }, { r: "F1 * F1 * R F1 * F1 * R F1", sol: "rep2(rep2(F col) TR) F" },
      { r: "F3 R F3 R F3 R F1", sol: "rep3(rep3(F) TR) F" }, { r: "M F1 M F1 R M F1 M F1 R F1", sol: "rep2(rep2(mine F) TR) F" }],
      "Kanyonun basamakları! Bir döngünün içine başka bir döngü koy.", "İç içe döngü: içteki döngü, dıştaki döngünün her turunda baştan sona çalışır.", ["Döngü içinde döngü olur.", "Önce küçük örüntüyü, sonra büyüğünü bul."]),
    k3L("Bayrak Dik", ["F", "TL", "TR", "plant", "water", "jump", "rep"], "loop", [
      "F1 P F1 P F1 P F1", "F2 P F2 P F2 P F1", { r: "F1 P F1 P R F1 P F1 P R F1", sol: "rep2(rep2(F plant) TR) F" },
      "F1 P J F1 P J F1", { r: "F1 P F1 P L F1 P F1 P L F1", sol: "rep2(rep2(F plant) TL) F" }, "F2 P F2 P F1"],
      "Keşfettiğin yerlere bayrak dik, kaktüs çiçeklerini sula! Eşit aralıkları döngüyle yap.", "Bayrak dik: bulunduğu işaretli kareye bayrak diker. İç içe döngü de kullanabilirsin.", ["Eşit aralık = döngü.", "Köşeler de örüntüye girer."]),
    k3L("Labirent: Duvarı İzle", ["F", "TL", "TR", "until", "ifwall"], "lin", [
      { r: "F3 R F2 R F3 R F1", sol: UNTIL_R }, { r: "F4 R F3 R F2", sol: UNTIL_R }, { r: "F3 L F3 L F1", sol: UNTIL_L },
      { r: "F2 L F3 L F2 L F1", sol: UNTIL_L }, { r: "F1 R F1 R F2 R F2", sol: UNTIL_R }, { r: "F4 L F2 L F3", sol: UNTIL_L }],
      "Kanyon bir labirent! Tek bir kuralla çıkışı bul: önün kapanınca dön.", "Kısa bir kural, uzun bir yolu çözer: hedefe kadar tekrarla, önüm kapalıysa dön, ilerle.", ["Algoritma her yolda işe yarayan adımlardır.", "Yöne göre kuralı seç."]),
    k3L("Böceği Bul", ["F", "TL", "TR", "mine", "bridge", "col", "plant", "rep", "until", "ifore", "ifwater", "ifitem", "ifwall"], "lin", [
      { r: "F1 M F2 B F2", pre: "until(ifwater(bridge) F)", sol: "until(ifore(mine) ifwater(bridge) F)" }, { r: "F3 R F3", pre: UNTIL_L, sol: UNTIL_R },
      { r: "F1 * M F2", pre: "until(F ifitem(col))", sol: "until(ifore(mine) F ifitem(col))" }, { r: "F2 R F2 R F2", pre: "rep3(rep2(F) TL)", sol: "rep3(rep2(F) TR)" },
      { r: "F1 P F1 P F1 P F1", pre: "rep3(plant F) F", sol: "rep3(F plant) F" }, { r: "M F2 B F2", pre: "until(ifore(mine) F)", sol: "until(ifore(mine) ifwater(bridge) F)" }],
      "Kaşifin kodlarında böcekler! Her kodu çalıştır, nerede yanıldığını bul.", "Kod hazır ama yanlış: eksik koşul, yanlış yön ya da yanlış sıra olabilir.", ["Böcek bulmak için izle.", "Tek değişiklik, yeni deneme."]),
    k3L("Üç Koşul", ["F", "TL", "TR", "mine", "bridge", "until", "ifore", "ifwater", "ifwall"], "until(ifwall(TR) ifore(mine) ifwater(bridge) F)", ["F2 M F1 R F2 B F2", "M F2 R F1 B F2", "F1 B F2 R M F2", "F3 R F1 M F2 R F2", "B F2 R F2 M F2", "M F1 B F2 R F1 M F2"],
      "Büyük mağara: dönemeçler, kayalar ve sular. Tek kod hepsini çözsün!", "Döngüye üç koşul: önüm kapalıysa sağa dön, maden varsa kaz, su varsa köprü kur; sonra ilerle.", ["Koşulların sırası önemlidir.", "Önce dön, sonra önüne bak."]),
    k3L("Hazine Yolu: Dört Koşul", ["F", "TL", "TR", "mine", "bridge", "col", "until", "ifore", "ifwater", "ifitem", "ifwall"], "until(ifwall(TR) ifore(mine) ifwater(bridge) F ifitem(col))", ["F1 * M F2 R F2", "B F2 * R F1 M F2", "F2 * R F1 B F2 * F1", "M F2 * F1 R F2 B F2", "F1 * F1 * R M F2", "F2 R F1 * B F2 R F2"],
      "Hazinenin yolu uzun: mücevherler de var! Dört koşullu akıllı kod yaz.", "Döngüde dört koşul: dön, kaz, köprü kur, ilerle, sonra burada mücevher varsa topla.", ["Akıllı kod karar verir.", "Her koşulu bir kez test et."]),
    k3L("Final: Mağara Kaşifi", ["F", "TL", "TR", "mine", "bridge", "col", "rep", "until", "ifore", "ifwater", "ifitem", "ifwall"], "until(ifwall(TR) ifore(mine) ifwater(bridge) F ifitem(col))", ["M F1 * B F2 R F2 M F2", "F2 * R F2 B F2 R M F2", "B F2 M F2 * R F3", "F1 * R B F2 M F2 R F1", "M F2 * R F1 B F2 * F1", "F3 R F1 * M F2 R B F2"],
      "Final! Hazine sandığı kanyonun en derininde. Bu yıl öğrendiğin her şeyle ulaş.", "Planla: hangi koşullar gerekli? Kodla, test et, düzelt.", ["Planla, kodla, test et.", "Kaşifler pes etmez."]),
  ],
};
/* her derse 4 bölüm daha (öğretmen isteği: ders başına 10 bölüm; 7–10. bölümler yeni yollar, "tamamla" (pre: kodun başı hazır)
   ve tek hatalı hazır kodla çeşitlenir; aynı yolun tekrarı yok) */
const K3_MORE = {
  1: [
    ["U5", "D5", { r: "U6", pre: "U U U" }, { r: "D6", pre: "D D" }],
    ["R5", "L5", { r: "R6", pre: "R R" }, { r: "L6", pre: "L L L" }],
    ["R5", "D4", "L4 U3", { r: "U6", pre: "rep3(U)" }],
    ["U3 R3", "L3 U2", "R1 U2 R2", "U2 R2 D1 R1"],
    ["D2 * R2", "L1 * U2 * U1", "U3 * L2", "U2 * D1 R2"],
    ["U1 J U1 J U1", "R2 J R1 U2", "D1 J D1 R2", "U2 R1 J R1 U1"],
    ["R3 * U2 * L1", "D2 * R2 U1 * R1", "L2 * D2 R1 * R1", "R3 * L1 U2 * U1"],
    ["L2 C U2 C U1", "U1 * U1 C U1 * U1", "R1 C R1 J R1", "D2 C R2 * R1"],
    [{ r: "R2 U2", pre: "R R D D" }, { r: "U3 * R1", pre: "U U U R" }, { r: "L1 U2 L1", pre: "L U U U L" }, { r: "D2 * L2", pre: "D col D L L" }],
    ["R2 P R2 P R1", "U1 P U1 P U1 P U1", "D2 P R2 P U1", "L1 P U2 P L2"],
    ["R1 P R1 * R1", "U2 * L2 P U1", "D1 P D1 J D1 R1", "R2 * U2 P L1 * L1"],
    ["R1 * R1 * R1 * U2 P U1", "U2 P U1 J U1 * R1", "L1 C L1 C L1 C U1", "D2 * R1 J R1 C R1"],
  ],
  2: [
    ["F5", "F2 * F3", "F1 * F2 * F2", { r: "F3 * F3", pre: "F F F col" }],
    ["F2 R F2", "F1 L F1 L F2", "F2 R F1 L F2", "F3 L F2 R F1"],
    ["F7", "F4 R F4 L F3", "F3 R F3 R F3", "F2 L F2 L F2 R F2"],
    ["F1 L F3 * T F1 R F1", "F3 * T F1 R F2", "F2 R F2 * T F1 L F1", "F1 R F3 * T F1 L F2"],
    ["F2 * T F1 L M F2", "F2 M F2 L F1", "F1 R F1 M F2", "M F1 M F1 R F1 M F2"],
    ["M F1 M F1 M F1 M F1 M F2", "F2 M F1 M F1 M F2", "F1 M F2 * M F2 * F1", "M F1 M F1 L M F1 M F1 L F1"],
    ["J F1 J F1 J F1", "F2 R F1 J F2", "F1 J F1 L F2 J F1", "F3 J F1 R F1"],
    ["F2 C R F2 * F1", "F1 C F1 J F1", "M F2 C M F2", "F1 C L F2 C F1"],
    ["F1 L F1 R F1 L F1 R F1 L F1", "F2 R F2 L F2 R F2 L F1", "F1 R F2 L F1 R F2 L F1 R F1", "F3 L F1 R F3 L F1 R F1"],
    ["F1 P F1 P F1 P F1 P F1", "F2 P F2 P L F2 P F1", "F3 P T F1 R F2 P F1", "F1 P R F1 P R F1 P F1"],
    [{ r: "F3 L F1", pre: "F F F TR F" }, { r: "F2 M F2", pre: "F F F F" }, { r: "F1 * F1 * F1", pre: "F col F F" }, { r: "F1 R F2 * F1", pre: "F TR F col F F" }],
    ["M F1 M F1 M F1 R F2 * F1", "F2 J F1 C F2 P F1", "F1 * F1 * F1 * R F1 M F2", "F2 C R F2 J F1"],
  ],
  3: [
    ["F3 R J F2", "F2 * L F2 L F1", "F1 R F2 * T F1 L F2", "F2 L F1 R F1 L F1"],
    ["F2 * F2 * F2 * F1", "F3 L F3 L F3", "F1 C F1 C F1 C R F2", "F1 R F1 L F1 R F1 L F1 R F1"],
    ["F1 L B F2 R F1", "F3 * T F1 R B F2", "F1 B F1 J F1 R F1", "F2 B F2 L F1 B F2"],
    ["B F2 L B F2 L B F2", "F1 B F2 B F2 R F2", "F1 C B F2 C B F2", "F1 R B F2 B F2 L F1"],
    [{ r: "R F1 L F1 R F1 L F1 R F1 L F1", sol: "until(TR F TL F)" }, "F10", { r: "F12", pre: "F F F F" }, { r: "L F1 R F1 L F1 R F1 L F1 R F1 L F1 R F1 L F1 R F1", sol: "until(TL F TR F)" }],
    ["B F2 B F2 B F2", { r: "F1 B F2 R F1 B F1", seg: "ifwater(bridge) F" }, { r: "B F2 L F2 B F1", seg: "ifwater(bridge) F" }, { r: "F1 B F3 B F2", pre: "until(F)" }],
    ["F1 * F4", { r: "F2 * F2 R F1 * F2", seg: "F ifitem(col)" }, { r: "F1 * F2 L F2 * F1", seg: "F ifitem(col)" }, { r: "F3 * F2 * F1", pre: "until(F col)" }],
    ["F2 P F2 P F2 P F2 P F1", "F1 P L F1 P L F1 P F1", "F2 P T F1 L F1 P F1", "F1 P J F1 P J F1"],
    [{ r: "F4 R F2", sol: UNTIL_R }, { r: "F2 R F3 R F1", sol: UNTIL_R }, { r: "F2 L F2 L F3", sol: UNTIL_L }, { r: "F1 L F2 L F2 L F1", sol: UNTIL_L }],
    [{ r: "F3 * T F1 L F2", pre: "F F F col TR F TL F F" }, { r: "B F2 B F2", pre: "until(F)", sol: "until(ifwater(bridge) F)" }, { r: "F2 * F2 * F1", pre: "until(F)", sol: "until(F ifitem(col))" }, { r: "F3 R F3", pre: UNTIL_L, sol: UNTIL_R }],
    ["F2 * B F2", { r: "F1 * B F2 R F1 * F1", seg: "ifwater(bridge) F ifitem(col)" }, { r: "B F2 * L F2 B F2", seg: "ifwater(bridge) F ifitem(col)" }, { r: "F2 * B F2 * F1", pre: "until(ifwater(bridge) F)" }],
    ["F3 R F2 * F1", "B F2 R F2 * F1", "F1 * F2 R F1 B F2", "F2 R B F2 R F2"],
  ],
  4: [
    ["B F2 B F2 B F2", { r: "F2 B F2 L F1 B F2", seg: "ifwater(bridge) F" }, "F2 B F3", { r: "F1 B F2 B F3", pre: "until(F)" }],
    [{ r: "F4 R F2 R F2", sol: UNTIL_R }, { r: "F2 L F4", sol: UNTIL_L }, { r: "F3 R F1 R F3", sol: UNTIL_R }, { r: "F3 L F3 L F2", sol: UNTIL_L }],
    ["M F3", { r: "F1 M F1 R M F1 M F2", seg: "ifore(mine) F" }, "M F2 M F3", { r: "F2 M F2 M F2", pre: "until(F)" }],
    ["M F2 M F2 B F2", { r: "B F1 R B F1 M F2", seg: "ifore(mine) ifwater(bridge) F" }, "F3 M F1 B F2", { r: "F1 B F2 M F2", pre: "until(ifore(mine) F)" }],
    [{ r: "F2 * L M F2 * F1", seg: "ifore(mine) F ifitem(col)" }, "F1 M F2 * M F2", "F1 * F1 * F1 M F2", { r: "M F2 * F1 M F2", pre: "until(ifore(mine) F)" }],
    [{ r: "F2 L F2 L F2", sol: "rep3(rep2(F) TL)" }, { r: "F1 * F1 * L F1 * F1 * L F1", sol: "rep2(rep2(F col) TL) F" },
      { r: "F2 R F2 R F2 R F1", sol: "rep3(rep2(F) TR) F" }, { r: "M F1 M F1 L M F1 M F1 L F1", sol: "rep2(rep2(mine F) TL) F" }],
    ["F1 P F1 P F1 P F1 P F1", { r: "F2 P F2 P R F2 P F2 P R F1", sol: "rep2(rep2(F F plant) TR) F" }, "F1 Q F1 P F1 Q F1 P F1", "F2 P T F1 L F1 Q F1 P F1"],
    [{ r: "F2 R F3 R F2 R F1", sol: UNTIL_R }, { r: "F5 R F2", sol: UNTIL_R }, { r: "F3 L F2 L F3 L F1", sol: UNTIL_L }, { r: "F2 L F4 L F2", sol: UNTIL_L }],
    [{ r: "F2 B F2 M F2", pre: "until(ifwater(bridge) F)", sol: "until(ifore(mine) ifwater(bridge) F)" }, { r: "F2 L F3", pre: UNTIL_R, sol: UNTIL_L },
      { r: "F2 * T F1 L F2", pre: "F F col TR F TL F F" }, { r: "M F2 * F1", pre: "until(F ifitem(col))", sol: "until(ifore(mine) F ifitem(col))" }],
    ["F2 R M F2 B F2", "M F2 B F2 R F2", "F1 B F2 R F2 M F2", "B F1 M F2 R F3"],
    ["F2 * R F2 M F2", "M F2 * B F2 R F1", "F1 * F1 R B F2 * F1", "B F2 R F1 * M F2 * F1"],
    ["F3 * R M F2 B F2", "M F2 B F2 * R F2", "F1 * B F2 R F2 * M F2", "B F1 M F2 * R F3"],
  ],
};
/* 1. sınıfa her derse 4 bölüm daha (öğretmen isteği: dersler çabuk bitiyordu; tekrar değil çeşitlilik): zıplanacak kütükler,
   kelebekler, sulanacak çiçekler ve iki yoldan birini seçme ({r, alt}: alt = başlangıçtan aynı hedefe ikinci yol; ikisi de çözer) */
const K3_MORE1 = [
  ["U2 J U1", "D1 J D2", "U1 J U1 J U1", "D2 J D1"],
  ["R2 J R1", "L1 J L2", "R1 J R1 J R1", "L2 J L1"],
  [{ r: "U4", alt: "R1 U4 L1" }, "R1 J R1 J R1", { r: "R4", alt: "U1 R4 D1" }, "U1 J U1 J U1 J U1"],
  [{ r: "U2 R2", alt: "R2 U2" }, { r: "U3 L3", alt: "L3 U3" }, "U1 J U1 R2", { r: "R2 U2 R1", alt: "U2 R3" }],
  ["U1 * U1 J U1", "R1 J R1 * R1", { r: "U1 * U1 R2", alt: "U1 R2 U1" }, "R1 * R1 * R1 J R1"],
  ["U1 J U1 J U1 J U1", { r: "R1 J R2", alt: "U1 R5 D1" }, "D1 J D1 L2", "U2 J U1 R1 J R1"],
  ["U1 * U1 J U1 * U1", { r: "U1 * R3", alt: "U1 R1 U1 R2 D1" }, "L1 * L1 J L1 * U1", "U2 * R1 J R1 * U1"],
  ["U1 C U1 J U1", "R1 C R1 * R1 C R1", { r: "U1 C U2", alt: "U1 R1 U2 L1" }, "L2 C U1 J U1"],
  [{ r: "U1 J U1", pre: "U U U" }, { r: "R1 C R1", pre: "R col R" }, { r: "U2 * R1 J R1", pre: "U U col R R R" }, { r: "L1 J L1 * U1", pre: "L jump L U col" }],
  ["U2 Q U1", "R1 Q R1 Q R1", "U1 P R1 Q R1", { r: "U1 Q U2", alt: "U1 R1 U2 L1" }],
  ["U1 * R1 Q R1 P R1", "R1 J R1 Q U1", "U1 C U1 Q U1 * U1", { r: "R1 Q R3 U1", alt: "R1 U1 R3" }],
  ["U1 * U1 J U1 Q R1 C R1", { r: "U1 Q U1 R3", alt: "U1 R3 U1" }, "R1 P R1 Q R1 * R1 C R1", "U2 J U1 Q L2 * L1"],
];
/* rota → düz kod (bölümün örnek çözümü) */
function k3LinSol(route, mode) {
  const out = []; let turn = null;
  for (const tk of route.split(" ")) {
    const m = /^([RLUDFT])(\d*)$/.exec(tk), n = Number(m?.[2] || 1);
    if (mode === "abs") { if (m) for (let i = 0; i < n; i++) out.push(m[1]); }
    else if (m && m[1] !== "F") { if (mode === "git") turn = m[1]; else out.push(...(m[1] === "R" ? ["TR"] : m[1] === "L" ? ["TL"] : ["TR", "TR"])); continue; }
    else if (m) { for (let i = 0; i < n; i++) { if (mode === "git" && turn) { out.push({ R: "RG", L: "LG", T: "BK" }[turn]); turn = null; } else out.push(mode === "git" ? "FW" : "F"); } }
    if (tk === "J") out.push("jump"); if (tk === "C") out.push("net"); if (tk === "Q") out.push("water");
    if (tk === "*") out.push("col"); if (tk === "P") out.push("plant"); if (tk === "M") out.push("mine"); if (tk === "B") out.push("bridge");
  }
  return out;
}
/* düz kodu tekrarla ile kısalt: art arda en az 2 kez yinelenen 1–4 bloklu parçalar (en çok kazandıran önce) */
function k3Compress(ops) {
  const out = []; let i = 0;
  while (i < ops.length) {
    let best = null;
    for (let L = 1; L <= 4; L++) {
      let k = 1; while (i + (k + 1) * L <= ops.length && ops.slice(i, i + L).join() === ops.slice(i + k * L, i + (k + 1) * L).join()) k++;
      const save = (k - 1) * L - 1; if (k >= 2 && save > 0 && (!best || save > best.save)) best = { L, k, save };
    }
    if (best) { out.push(`rep${best.k}(${ops.slice(i, i + best.L).join(" ")})`); i += best.L * best.k; } else out.push(ops[i++]);
  }
  return out.join(" ");
}
/* seg: yol dönemeçlere bölünür, her düz parça aynı koşullu gövdeyle yinelenir (öğretmen isteği: koşul derslerinde de dönüşlü yollar)
   ör. "F1 B F2 R B F2" + "ifwater(bridge) F" → "rep3(ifwater(bridge) F) TR rep2(ifwater(bridge) F)" */
function k3SegSol(route, body) {
  const out = []; let n = 0; const flush = () => { if (n > 1) out.push(`rep${n}(${body})`); else if (n === 1) out.push(body); n = 0; };
  for (const tk of route.split(" ")) { const m = /^F(\d*)$/.exec(tk); if (m) n += Number(m[1] || 1); else if (tk === "R" || tk === "L" || tk === "T") { flush(); out.push(tk === "R" ? "TR" : tk === "L" ? "TL" : "TR TR"); } }
  flush(); return out.join(" ");
}
/* bütün dersler düz listede: {g, no, t, pal, s, f, i, levels: [{r, sol, pre}]} */
const K3_ALL = [1, 2, 3, 4].flatMap((g) => K3_LESSONS[g].map((L, k) => {
  const mode = K3_GRADES[g].hero === "abs" ? "abs" : K3_GRADES[g].hero;
  const levels = [...L.lv, ...(K3_MORE[g]?.[k] ?? []), ...(g === 1 ? K3_MORE1[k] : [])].map((x) => {
    const o = typeof x === "string" ? { r: x } : { ...x }, lin = k3LinSol(o.r, mode);
    o.sol ??= o.seg ? k3SegSol(o.r, o.seg) : L.sol === "lin" ? lin.join(" ") : L.sol === "loop" ? k3Compress(lin) : L.sol;
    return o;
  });
  return { g, no: k + 1, ...L, levels };
}));
const k3Lesson = (g, no) => K3_ALL.find((x) => x.g === g && x.no === no);

/* topla bloğunda çuvala giren nesne (oyun ve platform ortak): elma, altın külçe, kristal, yakut */
var K3_GRAB_IT = {
  1: `<path d="M24 12c-6-4-15-1-15 9 0 9 7 17 15 15 8 2 15-6 15-15 0-10-9-13-15-9z" fill="#e5332a" stroke="#8f1d17" stroke-width="2"/><path d="M24 12c0-4 2-7 5-8" stroke="#6b4423" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M26 9c4-3 8-2 10 0-3 3-7 3-10 0z" fill="#3fa34d"/><ellipse cx="16" cy="19" rx="3" ry="4.5" fill="#fff" opacity=".45"/>`,
  2: `<path d="M8 30l6-12h20l6 12z" fill="#f2c230" stroke="#9a6d00" stroke-width="2" stroke-linejoin="round"/><path d="M14 18h20l-3 5H17z" fill="#ffe17a"/>`,
  3: `<path d="M24 4l11 14-11 26-11-26z" fill="#9fdcff" stroke="#2a7fb8" stroke-width="2" stroke-linejoin="round"/><path d="M13 18h22M24 4v40" stroke="#2a7fb8" stroke-width="1.2" opacity=".7"/>`,
  4: `<path d="M15 8h18l7 10-16 22L8 18z" fill="#e8344a" stroke="#7a0a18" stroke-width="2" stroke-linejoin="round"/><path d="M8 18h32M15 8l5 10 4-10 4 10 5-10M20 18l4 22 4-22" stroke="#7a0a18" stroke-width="1.1" fill="none"/>`,
};
