# Derived ankle motion geometry

This directory contains anatomy-derived geometry used for ATLASCEND Kinesiology's ankle-motion visualization. It is separate from the original application code.

## Sources and required attribution

The geometry is derived from `skeletal.glb`, `joints.glb`, and `muscular.glb` from `nqwrc/3d-anatomy`, pinned in [`../../config/model-assets.js`](../../config/model-assets.js). Those source models derive from BodyParts3D and Z-Anatomy. Retain both attributions when redistributing this geometry or a derived model:

> BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan
>
> Z-Anatomy - The open source atlas of anatomy - CC-BY-SA 4.0

## License

This cache contains geometry adapted from the upstream anatomy models. Their required attributions and applicable ShareAlike conditions continue to apply to this model-derived material. This notice does not grant a license to the original application code, original teaching material, or ATLASCEND brand. The original application portions are not offered under an open-source or general reuse license. See the project [license scope](../../LICENSE.md) and [credits](../../CREDITS_AND_LICENSES.md).

## Changes in this cache

- `positions.bin.gz` stores modified ankle vertex trajectories for the joint, muscle, ligament, and retinaculum display.
- `normals.bin.gz` stores display normals for the derived geometry.
- Changes include attachment transport, muscle excursion, exterior contact routing, interpolation, and clearance adjustments.

These are educational visualizations. They do not represent measured force, validated tissue strain, or a clinical result. Generation metadata and limitations are documented in [`cache.json`](cache.json) and [`../../docs/ANKLE_UI_PERFORMANCE.md`](../../docs/ANKLE_UI_PERFORMANCE.md).
