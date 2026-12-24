"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "password-generator": dynamic(() => import("./password-generator").then((m) => m.PasswordGeneratorPage), { loading }),
    "password-strength-checker": dynamic(() => import("./password-strength-checker").then((m) => m.PasswordStrengthCheckerPage), { loading }),
    "pin-generator": dynamic(() => import("./pin-generator").then((m) => m.PinGeneratorPage), { loading }),
    "random-string-generator": dynamic(() => import("./random-string-generator").then((m) => m.RandomStringGeneratorPage), { loading }),
    "random-hex-generator": dynamic(() => import("./random-hex-generator").then((m) => m.RandomHexGeneratorPage), { loading }),
    "random-bytes-generator": dynamic(() => import("./random-bytes-generator").then((m) => m.RandomBytesGeneratorPage), { loading }),
    "secret-key-generator": dynamic(() => import("./secret-key-generator").then((m) => m.SecretKeyGeneratorPage), { loading }),
    "backup-codes-generator": dynamic(() => import("./backup-codes-generator").then((m) => m.BackupCodesGeneratorPage), { loading }),
    "totp-generator": dynamic(() => import("./totp-generator").then((m) => m.TotpGeneratorPage), { loading }),
    "uuid-generator": dynamic(() => import("./uuid-generator").then((m) => m.UuidGeneratorPage), { loading }),
    "nanoid-generator": dynamic(() => import("./nanoid-generator").then((m) => m.NanoidGeneratorPage), { loading }),
    "encrypt-text": dynamic(() => import("./encrypt-text").then((m) => m.EncryptTextPage), { loading }),
    "decrypt-text": dynamic(() => import("./decrypt-text").then((m) => m.DecryptTextPage), { loading }),
    "decrypt-file": dynamic(() => import("./decrypt-file").then((m) => m.DecryptFilePage), { loading }),
    "encrypted-zip-creator": dynamic(() => import("./encrypted-zip-creator").then((m) => m.EncryptedZipCreatorPage), { loading }),
    "bcrypt-generator": dynamic(() => import("./bcrypt-generator").then((m) => m.BcryptGeneratorPage), { loading }),
    "argon2-hash": dynamic(() => import("./argon2-hash").then((m) => m.Argon2HashPage), { loading }),
    "hash-identifier": dynamic(() => import("./hash-identifier").then((m) => m.HashIdentifierPage), { loading }),
    "key-pair-generator": dynamic(() => import("./key-pair-generator").then((m) => m.KeyPairGeneratorPage), { loading }),
    "rsa-key-generator": dynamic(() => import("./rsa-key-generator").then((m) => m.RsaKeyGeneratorPage), { loading }),
    "ssh-key-generator": dynamic(() => import("./ssh-key-generator").then((m) => m.SshKeyGeneratorPage), { loading }),
    "ssh-key-fingerprint": dynamic(() => import("./ssh-key-fingerprint").then((m) => m.SshKeyFingerprintPage), { loading }),
    "pem-der-converter": dynamic(() => import("./pem-der-converter").then((m) => m.PemDerConverterPage), { loading }),
    "jwk-pem-converter": dynamic(() => import("./jwk-pem-converter").then((m) => m.JwkPemConverterPage), { loading }),
    "csr-generator": dynamic(() => import("./csr-generator").then((m) => m.CsrGeneratorPage), { loading }),
    "certificate-decoder": dynamic(() => import("./certificate-decoder").then((m) => m.CertificateDecoderPage), { loading }),
    "jwt-generator": dynamic(() => import("./jwt-generator").then((m) => m.JwtGeneratorPage), { loading }),
    "jwt-expiry-inspector": dynamic(() => import("./jwt-expiry-inspector").then((m) => m.JwtExpiryInspectorPage), { loading }),
    "crypto-recipe-workbench": dynamic(() => import("./crypto-recipe-workbench").then((m) => m.CryptoRecipeWorkbenchPage), { loading }),
};
