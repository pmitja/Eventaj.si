export const retroPhoto = {
  path: "/retro-fotoaparati-za-svate",
  name: "Retro fotoaparati",
  price: 149,
  options: ["Cel vikend", "Ob Photo Boothu", "Ob 360° Boothu"],
} as const;

export const retroVideo = {
  path: "/retro-video-kamera-za-poroko",
  name: "Retro video kamera",
  extraCamera: 60,
  packages: [
    { length: "5–8 min", price: 249, tagline: "Kratek film z glasbo, od prvih priprav do plesa." },
    { length: "8–10 min", price: 329, tagline: "Več časa za zdravice, izjave prijateljev in zabavo na plesišču." },
    { length: "10+ min", price: 399, tagline: "Daljši poročni film, ki spremlja ves dan skozi oči svatov." },
  ],
} as const;

// Refundable deposit and the most we charge per lost or destroyed item, in EUR.
export const retroDeposit = {
  photoSet: 150,
  oneCamera: 100,
  twoCameras: 150,
  withBooth: 50,
  refundHours: 48,
  replacement: { photoCamera: 90, videoCamera: 180, accessory: 15 },
} as const;

const depositRefund = `Vrnemo jo v ${retroDeposit.refundHours} urah po pregledu opreme in prenosu posnetkov.`;
const depositWithBooth = `Če najameta tudi Photo Booth ali 360° Booth z našim operaterjem, je varščina ${retroDeposit.withBooth} €.`;

export const retroPhotoDepositNote = `Vračljiva varščina za komplet je ${retroDeposit.photoSet} €. ${depositRefund} ${depositWithBooth}`;
export const retroVideoDepositNote = `Vračljiva varščina je ${retroDeposit.oneCamera} € za eno kamero in ${retroDeposit.twoCameras} € za dve. ${depositRefund} ${depositWithBooth}`;

export const retroPhotoDamageNote = `Običajnih prask in znakov uporabe ne zaračunamo. Za izgubljen ali uničen fotoaparat zaračunamo ${retroDeposit.replacement.photoCamera} €, za kabel pa ${retroDeposit.replacement.accessory} €.`;
export const retroVideoDamageNote = `Običajnih prask in znakov uporabe ne zaračunamo. Za izgubljeno ali uničeno kamero zaračunamo ${retroDeposit.replacement.videoCamera} €, za spominsko kartico ali kabel pa ${retroDeposit.replacement.accessory} €.`;

export function isRetroService(type: string) {
  return type === retroPhoto.name || type === retroVideo.name;
}

export function filmPrice(price: number, secondCamera: boolean) {
  return price + (secondCamera ? retroVideo.extraCamera : 0);
}
