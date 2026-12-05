# Samtycket – relationer, gränser och nätet (åk 7–9)

En skolapp för Skolappar.org om samtycke, relationer, nakenbilder och lagen – i ungdomarnas egen värld:
chattar, fester och relationer. Åldersanpassad för 13–15 år, inkluderande (namn som passar alla kön, par av
olika och samma kön), utan explicita scener och utan skuld eller skam. Alla personer är påhittade.

Ren HTML, CSS och JavaScript utan byggsteg. `core.js` och `style.css` är Skolappars startmall "stationer"
(oförändrade), `content.js` är innehållet, `app.js` stationerna och `app.css` utseendet.

## Stationer
1. **Är det ett ja?** – sex scener ur 21 (chatt, fest, relation); dra kortet till Tydligt ja / Inte ett ja / Osäkert – pausa och fråga.
2. **Läs signalerna** – fyra trådar ur 12; tryck på raden där någon borde ha stannat (eller "Allt verkar okej"), välj sedan vad som vore bra att säga.
3. **Omtanke eller kontroll?** – sju meddelanden ur 24 från en partner; dra mätaren till omtanke, varningssignal eller kontroll.
4. **Bilden och lagen** – först en simulering: en bild skickas vidare till tre åt gången (gissa först – 121 personer efter fyra varv, och ingen ångra-knapp). Sedan sex påståenden ur 18: stämmer eller stämmer inte.
5. **Gör en plan** – fyra situationer ur 12; avgör för varje steg om det hjälper eller inte (sprida, dölja, skuldbelägga).
6. **Slutquiz** – åtta blandade frågor ur 24; fel frågor kommer tillbaka.

Varje station: regeln på en rad och ett genomgånget exempel, ledtråd, förklaring av just det felet, felen kommer
tillbaka i omgången, "klar" vid 80 %, "Det här kan du nu" och en fråga att diskutera i klassen. Allt går med
finger, mus och tangentbord (lådorna och mätarens lägen är knappar; mätaren tar piltangenter).
"Fakta och hjälp" sammanfattar lagen och listar 112, Polisen 114 14, Bris 116 111, umo.se och 1177.

## Lgr22
- **BI.7-9.2.4** Människans reproduktion, sexualitet och identitet samt frågor om relationer, kärlek, ansvar, samtycke och ömsesidighet. Sexuellt överförbara sjukdomar och preventivmedel. (Appen tar upp samtycke, relationer och ansvar.)
- **SH.7-9.4.4** Rättssystemet i Sverige och principer för rättssäkerhet. Möjliga orsaker till och konsekvenser av olika typer av kriminalitet, till exempel korruption, våldsbrott, sexualbrott och hedersrelaterat våld och förtryck. Kriminalvårdens uppgifter.
- **SH.7-9.4.3** Friheter, rättigheter och skyldigheter i demokratiska samhällen. Dilemman som hänger samman med demokratiska rättigheter och skyldigheter, till exempel gränsen mellan yttrandefrihet och kränkningar i sociala medier.
- **RE.7-9.3.3** Samtal om och reflektion över livsfrågor utifrån elevernas egna tankar samt utifrån tolkningar inom religioner och andra livsåskådningar. Sådana frågor kan till exempel handla om identitet, kärlek, sexualitet och meningen med livet.

Även `curriculum.json`.

## Fakta som används
Sexualbrottslagen bygger på frivillighet sedan 2018 (brottsbalken 6 kap.); sexuell myndighetsålder 15 år
(med undantaget för nästan jämnåriga nämnt); kontakt med barn under 15 i sexuellt syfte; sexuella bilder på
någon under 18 – att sprida eller visa dem är barnpornografibrott; olaga integritetsintrång; kränkande
fotografering; straffmyndighet 15 år. Där det beror på omständigheterna står "kan vara" (oönskade nakenbilder
som sexuellt ofredande). Utelämnat: deepfakes, detaljer om undantag för innehav.

## Speldata
`window.skolappar?.event(...)`: `round_start` och `level` (stationens nummer 1–6) när en station startar,
`round_done` med procent när den är klar, `hint` för ledtrådar och fel, `sound_off` när ljudet stängs av.
