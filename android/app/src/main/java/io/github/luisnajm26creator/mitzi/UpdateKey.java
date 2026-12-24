package io.github.luisnajm26creator.mitzi;

/**
 * Parte pública de la llave con la que el autor firma SHA256SUMS.txt (ver scripts/firma.mjs y
 * shared/update-key.ts, que lleva la misma). La escribe `npm run llave:firma`. Vacía: todavía no
 * hay llave; con llave, una actualización sin firma válida no se instala.
 */
final class UpdateKey {
    static final String PUBLIC_KEY = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEsiganjCgezfG1ngha0LVRfwkSyP/1eCFCxJzEPdx+FADqZSF90x64J+eOvbbfNvYn0OYv7mWptO11osefVrEkA==";

    private UpdateKey() {}
}
