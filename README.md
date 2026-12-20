# Eläinpiha

Selainpeli pienille lapsille. Eläintä tökkäämällä se liikkuu ja pitää oman äänensä. Eläintä voi myös siirtää sormella tai hiirellä. Pelissä ei ole pisteitä, ajastinta eikä tavoitetta.

## Julkaisu

Peli on staattinen: HTML, CSS, JavaScript, kuvat ja äänet. Palvelimella ei tarvita build-vaihetta. Eläinten taustat on poistettu, ja animaatiot ovat läpinäkyviä WebP-kuvia, joten ne toimivat iPhonen Safarissa ja Androidin Chromessa. Vaakasuunnassa taustana on `assets/img/meadow.jpg` ja pystysuunnassa `assets/img/meadow-portrait.jpg`.

Pura `elainpeli.zip` kansion `elainpeli` sisään, esimerkiksi:

`https://joni.rapanen.fi/elainpeli/`

Kaikki polut ovat suhteellisia, joten peli toimii alikansiossa. Se toimii myös avaamalla `index.html` paikallisena tiedostona.

## Äänet

Peli soittaa vain tiedostoja `assets/audio/*.mp3`. Se ei soita videota eikä videon ääniraitaa. Lähteet ja lisenssit ovat tiedostossa `CREDITS.md`.

## Tiedostot

- `index.html` peli
- `credits.html` äänien lähteet
- `css/game.css`
- `js/game.js`
- `assets/img/` niitty ja eläinten lepokuvat
- `assets/anim/` läpinäkyvät animaatioarkit
- `assets/audio/` eläinten äänet
- `assets/fonts/Fredoka.woff2`
- `android/` offline-Android-sovellus. GitHub Pages tarjoilee edelleen juuren `index.html`-tiedostoa.

## Android

Kansion `android/` ohjeilla voi rakentaa allekirjoitetun `Elainpiha.apk`-tiedoston. Sovellus sisältää koko pelin, toimii ilman verkkoa eikä pyydä `INTERNET`-lupaa.
