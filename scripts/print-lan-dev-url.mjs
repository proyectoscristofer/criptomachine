import os from 'os';

const port = process.env.PORT || '5173';
const hosting = 'https://criptomachine.com';

console.log('\n--- URLs para Nox / emulador Android ---\n');
console.log(`Producción (PWA, recomendado):\n  ${hosting}\n`);

const ips = [];
for (const ifaces of Object.values(os.networkInterfaces())) {
  for (const iface of ifaces ?? []) {
    if (iface.family === 'IPv4' && !iface.internal) {
      ips.push(iface.address);
    }
  }
}

if (ips.length === 0) {
  console.log('No se encontró IP de red local. Usa la URL de producción arriba.\n');
} else {
  console.log('Desarrollo (npm run dev:nox en el PC primero):');
  for (const ip of ips) {
    console.log(`  http://${ip}:${port}`);
  }
  console.log('\nEn Nox: abre Chrome y pega una de esas URLs.\n');
}
