import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/security-tools",
    title: "Password, Key & Encryption Tools",
    description: "Generate passwords, keys and tokens, encrypt text, and read certificates on your own device.",
    keywords: [
        "password generator",
        "password strength checker",
        "pin generator",
        "random string generator",
        "random hex generator",
        "random bytes generator",
        "secret key generator",
        "backup codes generator",
        "totp generator",
        "uuid generator",
    ],
    applicationCategory: "SecurityApplication",
    featureList: [
        "Password Generator",
        "Password Strength Checker",
        "Pin Generator",
        "Random String Generator",
        "Random HEX Generator",
        "Random Bytes Generator",
        "Secret Key Generator",
        "Backup Codes Generator",
        "TOTP Generator",
        "UUID Generator",
        "NANOID Generator",
        "Encrypt Text",
        "Decrypt Text",
        "Decrypt File",
        "Encrypted Zip Creator",
        "BCRYPT Generator",
        "ARGON2 Hash",
        "Hash Identifier",
        "Key Pair Generator",
        "RSA Key Generator",
        "SSH Key Generator",
        "SSH Key Fingerprint",
        "PEM DER Converter",
        "Jwk PEM Converter",
        "Csr Generator",
        "Certificate Decoder",
        "JWT Generator",
        "JWT Expiry Inspector",
        "Crypto Recipe Workbench",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
