# License scope

Copyright (c) 2026 kharuyama-lab and the respective original rights holders.

## Original ATLASCEND application and brand

The original application code, original teaching material and ATLASCEND branding are not offered under an open-source or general reuse license. No CC BY-NC-SA or other general reuse license has been granted for those original portions. Their visibility on a website or repository does not add permission to modify, republish, redistribute or reuse them. See [TERMS_OF_USE.md](TERMS_OF_USE.md) for the educational use permitted to recipients.

## Anatomy model assets

At runtime this application requests only `skeletal.glb`, `joints.glb`, and `muscular.glb` from the pinned `nqwrc/3d-anatomy` revision listed in `config/model-assets.js`. It verifies each downloaded file against its recorded size and SHA-256. The checked files derive from BodyParts3D and Z-Anatomy and carry their attribution and ShareAlike conditions. The ankle motion geometry in `assets/ankle-motion/` is adapted from those models. Any distribution of adapted model material must preserve upstream attribution and comply with applicable ShareAlike conditions; this does not grant additional permission to reuse the original application code, teaching material, or brand.

The complete upstream model collection also contains other files with additional restrictions. In particular, its notice identifies an inner-ear contribution in `nervous.glb` and a kidney contribution in `visceral.glb` as non-commercial. This application does not request those files. The license of the complete upstream collection is not automatically the license of every individual model. Do not treat this application's selected subset as permission to redistribute the complete collection.

Required attribution strings and change notes are in [CREDITS_AND_LICENSES.md](CREDITS_AND_LICENSES.md) and [credits.html](credits.html). The full source notices are retained in `third_party/3d-anatomy/`.

## Other third-party components

Third-party software, data, and algorithms remain under their own licenses. The current components include Three.js (MIT), the Draco decoder (Apache-2.0), the SIMM spline implementation (Apache-2.0), and selected OpenSim Gait2392 reference data (CC BY 3.0). Their notices and attribution are linked from the credits page. No part of this file changes those terms.

## ATLASCEND name and brand artwork

The ATLASCEND name, wordmark, approved icon artwork, and other brand assets are not licensed for reuse here. No trademark right, right to imply endorsement, or right to reuse those brand assets is granted.

## Educational limitations

The displayed movement, muscle, and ligament behavior is an educational visualization. It is not a clinical measurement, validated force or tissue-strain estimate, diagnosis, or treatment recommendation. The application is provided without warranty.
