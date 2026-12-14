# Záhradný denník

Jednoduchá slovenská mobilná aplikácia na spoločnú starostlivosť o rastliny. Zaznamenávaš v nej zálievku a poznámky, sleduješ rastliny, ktorým treba venovať pozornosť, a môžeš pozvať ďalších členov do záhradky.

## Spustenie

1. Nainštaluj Node.js LTS a Expo Go do telefónu.
2. V priečinku projektu spusti `npm install`.
3. Spusti `npx expo start` a naskenuj QR kód v aplikácii Expo Go.

## Funkcie

- vytvorenie záhradky a pozvanie člena cez kód alebo QR,
- pridanie rastlín, miesta a orientačného intervalu zálievky,
- prehľad rastlín, ktoré potrebujú zálievku,
- zaznamenanie polievania a vlastných poznámok k rastline,
- uloženie údajov v zariadení.

## Poznámka k ukážkovej verzii

Táto verzia je lokálny prototyp. Údaje sa ukladajú na zariadení a medzi telefónmi sa zatiaľ nesynchronizujú; pozývací kód a QR sú pripravené pre používateľské rozhranie. Na zdieľanie záhradky medzi zariadeniami treba doplniť backend. Pri prvom spustení sú v aplikácii ukážkové záhradky.
