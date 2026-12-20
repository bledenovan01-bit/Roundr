# Roundr — sources de la signature sonore sportive

Sélection validée par le propriétaire le 20 décembre 2026. Les quatre WAV du pack Lot 2 sont copiés à l'identique, sans nouveau traitement. Les fichiers `whistle.wav`, `final.wav` et `free-final.wav` contiennent les mêmes octets du Buzzer sportif, conformément à la validation. Le son de confirmation existant est conservé sans déclencheur.

| Son | Source / auteur | Provenance |
|---|---|---|
| Buzzer sportif | [Naïma, Freesound 510026](https://freesound.org/people/Na%C3%AFma/sounds/510026/) | `01-debut-fin-match.wav`, silence initial retiré avant validation |
| Goal Horn prolongé | [SFXMint — Short Blast Goal Horn 08](https://sfxmint.com/sounds/goal-horn-08) | `02-but.wav`, variante prolongée validée |
| Airplane Cabin Chime | [Qvantor, Freesound 879806](https://freesound.org/people/Qvantor/sounds/879806/) | `03-echauffement-appel.wav`, variante B2 |
| Vibraphone grave | [Qvantor, Freesound 879784](https://freesound.org/people/Qvantor/sounds/879784/) | `04-alerte-temps.wav`, variante C (-7 demi-tons) |
| Confirmation (conservée) | [Menu Selection Click — NenadSimic, Freesound 171697](https://freesound.org/people/nenadsimic/sounds/171697/) | E1 équilibré, pack approuvé du 27 octobre 2026 |

Le pack Lot 2 indique une licence [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) pour les quatre sources. Les noms, URLs, empreintes des fichiers source et membres approuvés sont conservés dans `official-manifest.json`. La sonie courte estimée du pack est de -11,96 dB ; les crêtes individuelles sont au plus à -1 dBFS. L'équilibre perçu reste à vérifier sur téléphone et au bord du terrain.

## Correspondances par défaut

| Événement existant | Préférence / contexte | Ressource |
|---|---|---|
| Début / reprise de période | startSound / whistle | whistle.wav — Buzzer sportif |
| But | goalSound / alert | alert.wav — Goal Horn |
| 1 minute / 30 secondes restantes | minuteSound / gong | gong.wav — Vibraphone grave |
| Fin de période / prolongation | periodSound / gong, periodEnd | final.wav — Buzzer sportif |
| Échauffement / appel des équipes | warmupSound / prep | prep.wav — Airplane Cabin Chime |
| Transition d'intervalle | periodSound / gong, freeTransition | final.wav — Buzzer sportif |
| Fin du match | endSound / final | final.wav — Buzzer sportif |
| Fin du chrono libre | endSound / final, freeEnd | free-final.wav — Buzzer sportif |

Les clés historiques de préférence, le volume, les choix personnalisés et la désactivation restent inchangés. Le contexte de fin de période/étape résout le choix historique `gong` vers le Buzzer (et non vers le chime, réservé aux équipes par défaut). Les aperçus utilisent ce même contexte. Aucun nouveau déclencheur, aucune modification du moteur de jeu, du chrono, de la vibration ou de la coexistence musicale. Les notifications système à l'écran verrouillé utilisent toujours le mécanisme OS existant et non ces WAV embarqués.
