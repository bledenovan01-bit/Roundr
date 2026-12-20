# Roundr — signature sonore sportive, lot 2

Quatre sons validés le 20 décembre 2026, installés à l'octet près ; l'E1 historique reste inchangé et non connecté. WAV PCM stéréo, 44,1 kHz, 16 bits.

| Fichier | Son | Durée |
|---|---|---:|
| whistle.wav | Buzzer sportif | 2,606644 s |
| final.wav | Buzzer sportif (identique) | 2,606644 s |
| alert.wav | Goal Horn prolongé | 2,037823 s |
| gong.wav | Vibraphone grave, variante C | 1,647302 s |
| prep.wav | Airplane Cabin Chime, B2 | 2,237256 s |
| free-final.wav | Buzzer sportif (identique) | 2,606644 s |
| confirmation.wav | E1 conservé, sans événement | 0,227687 s |

`official-manifest.json` identifie le ZIP validé, ses membres, les sources et toutes les empreintes. `SOURCES.md` détaille les correspondances et la provenance. Les préférences, clés enregistrées, volume, options d'arrêt du son et déclenchements restent inchangés.

Vérifier sans écriture : `python scripts/prepare-official-audio.py <dossier-du-ZIP-Lot-2> --check`. Sans `--check`, les octets approuvés sont vérifiés avant installation ; le fichier de confirmation existant peut être conservé sans son ZIP historique si son empreinte est correcte. Aucun traitement audio n'est effectué. Ne pas relancer l'ancien `generate-sport-sounds.cjs` sur ces ressources.

`npm test` contrôle les sept empreintes indépendantes du manifeste, l'identité exacte des trois ressources Buzzer, le format PCM, les durées, les crêtes mesurées des nouvelles ressources, les choix personnalisés et les appels réels des aperçus. La recette de volume sur appareil reste à faire.
