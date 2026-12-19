# Credits and license scope

This file describes the components actually used by ATLASCEND Kinesiology. The application is a beta, browser-based educational 3D viewer for studying anatomy and joint movement. It is designed for free, non-commercial teaching and study; it is not a clinical measurement or decision tool.

The original application code, original teaching material, and ATLASCEND branding are not offered under an open-source or general reuse license. No CC BY-NC-SA or other general reuse license has been granted for those original portions. Their visibility on a public site or repository does not add permission to modify, republish, redistribute, or reuse them. The licenses listed below apply only to the identified third-party components and data; they do not license the application as a whole. See [LICENSE.md](LICENSE.md), [TERMS_OF_USE.md](TERMS_OF_USE.md), and the user-facing [credits page](credits.html).

## Anatomy models used at runtime

The application requests exactly three web GLB files from the pinned `nqwrc/3d-anatomy` revision `8ca3b7421bcfbe88b85859eb1983d5cf79f21749`:

- `skeletal.glb`
- `joints.glb`
- `muscular.glb`

The model bytes and SHA-256 digests are recorded in [`config/model-assets.js`](config/model-assets.js). The cached local copies used for review match those values. The application checks downloaded files against the same values before loading them. It does not request the other files in the upstream model library, including `nervous.glb` and `visceral.glb`.

The upstream notice identifies BodyParts3D and Z-Anatomy as sources of the selected anatomy geometry and requires these exact attributions:

> BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan
>
> Z-Anatomy - The open source atlas of anatomy - CC-BY-SA 4.0

The upstream license summary states that the remainder of its model library, with the two non-commercial components excluded, may be redistributed under CC BY-SA 4.0. The three files used here match the recorded size and SHA-256 for the pinned revision and are outside the two identified files. The ankle-motion cache and the precomputed upper-limb vertex/trajectory data modules contain adaptations of the selected skeletal and muscular models. The model-derived data values in the upper-limb motion-data, envelope and trajectory modules are distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) with the model attributions above. This does not change the license of the separate application code. Any distribution of adapted upstream model material must still meet the source attribution and ShareAlike conditions; those upstream conditions do not license the separate application code, original teaching material, or ATLASCEND branding.

The complete upstream library is a different scope: its `nervous.glb` includes inner-ear meshes under CC BY-NC-SA 4.0 and its `visceral.glb` includes a kidney mesh under CC BY-NC 4.0. The upstream project therefore labels its complete library non-commercial. Those two files are not requested by this application. Do not copy the full upstream library under the terms for this selected subset. See the pinned upstream [README and license summary](https://github.com/nqwrc/3d-anatomy/blob/8ca3b7421bcfbe88b85859eb1983d5cf79f21749/README.md) and the retained source notices in [`third_party/3d-anatomy/`](third_party/3d-anatomy/).

### Changes made to the anatomy presentation

The application adds structure-name mapping and grouping, color and visibility controls, joint positioning, camera and focus behavior, movement animation, and educational ligament and muscle visualization. The ankle geometry cache contains modified vertex trajectories and display normals. The upper-limb pose data contains edited vertex coordinates, displacements and movement guides. These are educational changes, not measured forces, validated tissue strain, or clinical output.

## Other software and reference data

| Component | Use in this application | License / notice |
| --- | --- | --- |
| Three.js 0.160.0 | 3D rendering | MIT; [`vendor/three/LICENSE`](vendor/three/LICENSE) |
| Draco decoder | Decoding compressed model geometry | Apache License 2.0; [`vendor/three/draco/LICENSE`](vendor/three/draco/LICENSE) |
| OpenSim SIMM spline algorithm | JavaScript spline implementation | Apache License 2.0; [`vendor/opensim/LICENSE`](vendor/opensim/LICENSE) and [`NOTICE`](vendor/opensim/NOTICE) |
| OpenSim Gait2392 reference trajectory excerpt | Reference data for a reviewed knee-motion path; the default display now uses a separately reviewed mesh-derived contact path | CC BY 3.0; [`third_party/opensim/GAIT2392_DATA_NOTICE.txt`](third_party/opensim/GAIT2392_DATA_NOTICE.txt) |

The source notices are included with the student distribution. Other upstream `nqwrc/3d-anatomy` components, including its descriptive lexicon and brain, nerve, inner-ear, and kidney models, are not loaded by this application.

## ATLASCEND name and artwork

The ATLASCEND name, wordmark, approved application icon, and brand artwork are not licensed for reuse here and do not imply endorsement by kharuyama-lab.
