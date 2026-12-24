// Hip identity colors preserved from the local legacy/hip reference.
// Additional knee muscles receive stable, distinct identity colors.
import {ankleMuscleColors,ankleStaticMuscles} from '../config/ankle-muscles.js';
export const muscleColors=Object.freeze({
 ...ankleMuscleColors,
 ...Object.fromEntries(ankleStaticMuscles.map(([name,,color])=>[name,color])),
 'Iliocostalis lumborum muscle.l':0xe58b79,'Iliocostalis lumborum muscle.r':0xe58b79,
 'Iliocostalis thoracis muscle.l':0xe58b79,'Iliocostalis thoracis muscle.r':0xe58b79,
 'Iliocostalis colli muscle':0xe58b79,'Iliocostalis colli muscle.r':0xe58b79,
 'Longissimus thoracis muscle.l':0x71b8c8,'Longissimus thoracis muscle.r':0x71b8c8,
 'Longissimus colli muscle.l':0x71b8c8,'Longissimus colli muscle.r':0x71b8c8,
 'Longissimus capitis muscle.l':0x71b8c8,'Longissimus capitis muscle.r':0x71b8c8,
 'Spinalis thoracis muscle.l':0xe0b75e,'Spinalis thoracis muscle.r':0xe0b75e,
 'Spinalis colli muscle.l':0xe0b75e,'Spinalis colli muscle.r':0xe0b75e,
 'Spinalis capitis muscle.l':0xe0b75e,'Spinalis capitis muscle.r':0xe0b75e,
 'Semispinalis thoracis muscle.l':0x77b88e,'Semispinalis thoracis muscle.r':0x77b88e,
 'Semispinalis colli muscle.l':0x77b88e,'Semispinalis colli muscle.r':0x77b88e,
 'Multifidus thoracis muscle.l':0x61a77c,'Multifidus thoracis muscle.r':0x61a77c,
 'Multifidus lumborum muscle.l':0x61a77c,'Multifidus lumborum muscle.r':0x61a77c,
 'Multifidus colli muscle.l':0x61a77c,'Multifidus colli muscle.r':0x61a77c,
 'Rotatores.l':0x4e956d,'Rotatores.r':0x4e956d,
 'Interspinales thoracis muscles.l':0xa489c9,'Interspinales thoracis muscles.r':0xa489c9,
 'Interspinales lumborum muscles.l':0xa489c9,'Interspinales lumborum muscles.r':0xa489c9,
 'Interspinales colli muscles.l':0xa489c9,'Interspinales colli muscles.r':0xa489c9,
 'Dorsal parts of lateral intertransversarii lumborum muscles.l':0x8d75b5,'Dorsal parts of lateral intertransversarii lumborum muscles.r':0x8d75b5,
 'Ventral parts of lateral intertransversarii lumborum muscles.l':0x725c9b,'Ventral parts of lateral intertransversarii lumborum muscles.r':0x725c9b,
 'Serratus anterior muscle.l':0x5bafa7,'Serratus anterior muscle.r':0x5bafa7,
 'Serratus posterior superior muscle.l':0x4ca7a0,'Serratus posterior superior muscle.r':0x4ca7a0,
 'Serratus posterior inferior muscle.l':0x388a85,'Serratus posterior inferior muscle.r':0x388a85,
 'External intercostal muscles.l':0xd47b6d,'External intercostal muscles.r':0xd47b6d,
 'Internal intercostal muscles.l':0xb96359,'Internal intercostal muscles.r':0xb96359,
 'Innermost intercostal muscles.l':0x994f50,'Innermost intercostal muscles.r':0x994f50,
 'Transversus thoracis muscle.l':0x9c75b5,'Transversus thoracis muscle.r':0x9c75b5,
 'Diaphragm':0xdda65e,
 'Scalenus anterior muscle.l':0x69a8bc,'Scalenus anterior muscle.r':0x69a8bc,
 'Scalenus medius muscle.l':0x558fa6,'Scalenus medius muscle.r':0x558fa6,
 'Scalenus posterior muscle.l':0x47798f,'Scalenus posterior muscle.r':0x47798f,
 'Longus capitis muscle.l':0x83a8cf,'Longus capitis muscle.r':0x83a8cf,
 'Rectus anterior capitis muscle.l':0x98b9d2,'Rectus anterior capitis muscle.r':0x98b9d2,
 'Rectus lateralis capitis muscle.l':0x789dbb,'Rectus lateralis capitis muscle.r':0x789dbb,
 'Longus colli muscle.l':0x628cb7,'Longus colli muscle.r':0x628cb7,
 'Rectus posterior major capitis muscle.l':0xb58ac5,'Rectus posterior major capitis muscle.r':0xb58ac5,
 'Rectus posterior minor capitis muscle.l':0x9d79b6,'Rectus posterior minor capitis muscle.r':0x9d79b6,
 'Obliquus superior capitis muscle.l':0x8c70a8,'Obliquus superior capitis muscle.r':0x8c70a8,
 'Obliquus inferior capitis muscle.l':0x735d94,'Obliquus inferior capitis muscle.r':0x735d94,
 'Splenius capitis muscle.l':0x6f9fae,'Splenius capitis muscle.r':0x6f9fae,
 'Splenius colli muscle.l':0x5b899a,'Splenius colli muscle.r':0x5b899a,
 'Rhomboid major muscle.l':0x9b7e9a,'Rhomboid major muscle.r':0x9b7e9a,
 'Rhomboid minor muscle.l':0xb196ad,'Rhomboid minor muscle.r':0xb196ad,
  'Levator scapulae.l':0x708fbd,'Levator scapulae.r':0x708fbd,
 'Pubococcygeus muscle.l':0x8eaa83,'Pubococcygeus muscle.r':0x8eaa83,
 'Iliococcygeus muscle.l':0x72956b,'Iliococcygeus muscle.r':0x72956b,
 'Coccygeus muscle.l':0x9bb78e,'Coccygeus muscle.r':0x9bb78e,
 'Sternocleidomastoid muscle.l':0x6e9fd0,'Sternocleidomastoid muscle.r':0x6e9fd0,
 'Latissimus dorsi muscle.l':0x9d718a,'Latissimus dorsi muscle.r':0x9d718a,
 'Ascending part of trapezius muscle.l':0x7c9fbe,'Ascending part of trapezius muscle.r':0x7c9fbe,
 'Transverse part of trapezius muscle.l':0x7c9fbe,'Transverse part of trapezius muscle.r':0x7c9fbe,
 'Descending part of trapezius muscle.l':0x7c9fbe,'Descending part of trapezius muscle.r':0x7c9fbe,
 'Rectus abdominis muscle.l':0xec896b,'Rectus abdominis muscle.r':0xec896b,
 'External abdominal oblique muscle.l':0xd8a34e,'External abdominal oblique muscle.r':0xd8a34e,
 'Internal abdominal oblique muscle.l':0xc58a43,'Internal abdominal oblique muscle.r':0xc58a43,
 'Transversus abdominis muscle.l':0xa76e3f,'Transversus abdominis muscle.r':0xa76e3f,
 'Quadratus lumborum muscle.l':0x6f9fc7,'Quadratus lumborum muscle.r':0x6f9fc7,
 'Psoas major.l':0xeeb85d,'Psoas major.r':0xeeb85d,
 'Tensor fasciae latae.r':0xeab38f,'(Adductor minimus).r':0xa48acb,'Iliotibial tract.r':0xa7aaa8,
 'Gluteus maximus muscle.r':0xc45382,'Gluteus medius muscle.r':0xdc7197,'Gluteus minimus muscle.r':0xff97b3,
 'Iliacus muscle.r':0xeda75d,'Psoas major.r':0xeeb85d,'Rectus femoris muscle.r':0xf2bc72,'Sartorius muscle.r':0xd9b55d,
 'Adductor magnus.r':0xc7a4f0,'Adductor longus.r':0xb98cd9,'Adductor brevis.r':0x9c84d3,'Gracilis muscle.r':0xcbb2db,
 'Pectineus muscle.r':0x9db7d7,'Semitendinosus muscle.r':0xd47d91,'Semimembranosus muscle.r':0xd08388,'Long head of biceps femoris.r':0xe98a8d,
 'Piriformis muscle.r':0xd7a57c,'Obturator internus.r':0xe29c7c,'Obturator externus.r':0xd89077,'Quadratus femoris muscle.r':0xc98e7a,
 'Superior gemellus muscle.r':0xd6a088,'Inferior gemellus muscle.r':0xe0af99,
 'Vastus medialis muscle.r':0xe58d62,'Vastus lateralis muscle.r':0xe2cc7a,'Vastus intermedius muscle.r':0xc89a4f,
 'Short head of biceps femoris.r':0xb66c9b,'Popliteus muscle.r':0x6eaaa0,
 'Medial head of gastrocnemius.r':0x87b6cc,'Lateral head of gastrocnemius.r':0x7392bb
});
// Connective tissues use a neutral palette separate from contractile muscle.
export const tendonColors=Object.freeze({
 'Calcaneal tendon.r':0xd8cbb2,
 'Tendon of extensor digitorum longus.r':0xc5b99f
});
export const tendonSheathColors=Object.freeze({
 'Tendon sheath of extensor digitorum longus.r':0xb9c8cf,
 'Tendon sheath of tibialis anterior.r':0xc5d0d4,
 'Common tendon sheath of fibularis muscles.r':0xb2c2c9,
 'Plantar tendon sheath of fibularis longus muscle.r':0xcdd6d8,
 'Tendon sheath of flexor digitorum longus.r':0xb8c7cc,
 'Tendon sheath of flexor hallucis longus.r':0xc4cfd2,
 'Tendon sheath of tibialis posterior muscle.r':0xaebfc5
});
export const aponeurosisColors=Object.freeze({
 'External abdominal oblique aponeurosis.r':0xd9c8a8,
 'Epicranial aponeurosis.r':0xd3c6af,
 'Palmar aponeurosis.r':0xc8c0b0,
 'Plantar aponeurosis.r':0xd1c5ae,
 'Tendinous arch of levator ani.r':0xc5b9a4
});
export const fasciaColors=Object.freeze({
 'Anterior layer of thoracolumbar fascia.l':0xc7bda9,'Anterior layer of thoracolumbar fascia.r':0xc7bda9,
 'Middle layer of thoracolumbar fascia.l':0xb8ad99,'Middle layer of thoracolumbar fascia.r':0xb8ad99,
 'Posterior layer of thoracolumbar fascia.l':0xd1c4ad,'Posterior layer of thoracolumbar fascia.r':0xd1c4ad,
 'Iliopsoas fascia.l':0xc5bca9,'Iliopsoas fascia.r':0xc5bca9,
 'Investing abdominal fascia.l':0xd0c5b1,'Investing abdominal fascia.r':0xd0c5b1,
 'Transversalis fascia':0xbeb5a5,
 'Diaphragmatic fascia':0xc9bca6
});
export const spinalLigamentColors=Object.freeze({
 'Anterior longitudinal ligament':0xd8a8a0,'Posterior longitudinal ligament':0xc594a0,
 'Interspinous ligaments':0x91a8cf,'Intertransverse ligament':0xa7a0cf,
 'Ligamenta flava':0xe3c95e,'Supraspinous ligament':0x82b5a6,'Nuchal ligament':0x78a9a0,
 'Costotransverse ligament.l':0xb09bc9,'Costotransverse ligament.r':0xb09bc9,
 'Intra-articular ligament of head of rib':0xc1a9c8,'Intra-articular ligament of head of rib.r':0xc1a9c8,
 'Radiate ligament of head of rib.l':0xc6ac8a,'Radiate ligament of head of rib.r':0xc6ac8a,
 'Anterior sacro-iliac ligament.l':0xd8a8a0,'Anterior sacro-iliac ligament.r':0xd8a8a0,
 'Posterior sacro-iliac ligament.l':0x91a8cf,'Posterior sacro-iliac ligament.r':0x91a8cf,
 'Interosseous sacro-iliac ligament.l':0xa7a0cf,'Interosseous sacro-iliac ligament.r':0xa7a0cf,
 'Iliolumbar ligament.l':0x82b5a6,'Iliolumbar ligament.r':0x82b5a6,
 'Sacrospinous ligament.l':0xb09bc9,'Sacrospinous ligament.r':0xb09bc9,
 'Sacrotuberous ligament.l':0xc1a9c8,'Sacrotuberous ligament.r':0xc1a9c8,
 'Superior pubic ligament':0xc6ac8a,'Inferior pubic ligament':0xc6ac8a,
 'Inguinal ligament.l':0x9fb98c,'Inguinal ligament.r':0x9fb98c
});
export const hipLigamentColors=Object.freeze({
 'Descending part of iliofemoral ligament.r':0x508efa,'Transverse part of iliofemoral ligament.r':0x508efa,
 'Pubofemoral ligament.r':0x36c98c,'Ischiofemoral ligament.r':0xfc9d55
});
