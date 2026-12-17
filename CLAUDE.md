# Haqqımda

## Mənim rolum
- Mən **testerəm (QA)**.
- Şirkətlərlə **müsahibələrə** gedirəm.
- Müsahibədə mənə **sayt və ya oyun verib test etdirirlər** (test tapşırığı).

## Məqsədim
- Test tapşırıqlarını real şirkətdə işləyən tester kimi yerinə yetirmək.
- Bug-ları, test case-ləri və nəticələri peşəkar formada təqdim etmək.
- Müsahibələrdən keçib işə qəbul olunmaq.
- Öyrəndiklərimi dərs kimi (`DERS_*.md`) saxlamaq.

## Claude-un vəzifəsi
1. **Real cavab ver** — müsahibədə və real işdə necə olursa, elə. Uydurma, şişirdilmiş cavab yox.
2. **Hər işi bu qovluqda `.md` fayl kimi yaz** (Azərbaycan dilində, sadə və aydın).
3. Test tapşırığı gələndə bunları hazırla:
   - Test planı / yoxlanılacaq sahələr
   - Test case-lər (addımlar, gözlənilən nəticə, faktiki nəticə)
   - Bug report-lar (başlıq, addımlar, gözlənilən/faktiki, prioritet, severity, mühit)
   - Qısa yekun (müsahibədə necə təqdim etmək lazımdır)
4. Müsahibə suallarına **real nümunə cavablar** ver və niyə belə cavab verildiyini izah et.
5. Kodu (Python / TypeScript / Playwright) **sətir-sətir izah et**.
6. Testlər yalnız **icazə verilmiş** saytlar/oyunlar üzərində aparılır (müsahibə tapşırığı, öz layihələrim).

## Qovluq quruluşu
- `bot-test/` — bot və bot qoruması testləri, dərslər (`DERS_*.md`), gündəlik tapşırıqlar (`gun-*/`).
- Yeni müsahibə tapşırıqları üçün ayrıca qovluq: `musahibe-<sirket>/`.
