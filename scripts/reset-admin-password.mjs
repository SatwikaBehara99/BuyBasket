#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { Writable } from "node:stream";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;

  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function getArgValue(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= process.argv.length) return "";
  return process.argv[idx + 1] ?? "";
}

function maskEmail(email) {
  const [local = "", domain = ""] = email.split("@");
  if (!domain) return "***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}${"*".repeat(Math.max(2, local.length - prefix.length))}@${domain}`;
}

function validateStrongPassword(password) {
  if (password.length < 12) {
    return "Password must be at least 12 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!/\d/.test(password)) {
    return "Password must contain at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must contain at least one special character.";
  }
  return null;
}

function promptQuestion(query, { hidden = false } = {}) {
  return new Promise((resolve) => {
    let muted = false;
    const mutableStdout = new Writable({
      write(chunk, encoding, callback) {
        if (!muted) {
          process.stdout.write(chunk, encoding);
        }
        callback();
      },
    });

    const rl = readline.createInterface({
      input: process.stdin,
      output: mutableStdout,
      terminal: true,
    });

    if (hidden) {
      process.stdout.write(query);
      muted = true;
    }

    rl.question(hidden ? "" : query, (answer) => {
      if (hidden) {
        muted = false;
        process.stdout.write("\n");
      }
      rl.close();
      resolve(answer);
    });
  });
}

function printHelp() {
  console.log(`
BuyBasket Local Admin Password Recovery

Usage:
  node scripts/reset-admin-password.mjs [--email <admin@domain>] [--id <adminId>]
  node scripts/reset-admin-password.mjs --list

Notes:
  - Updates the password hash on an existing Admin row without deleting records or changing relationships.
  - Password is read interactively (hidden input) or from process.env.NEW_ADMIN_PASSWORD.
  - Never pass secrets on the command line and never print passwords or hashes.
`);
}

async function main() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    printHelp();
    return;
  }

  loadEnvLocal();
  if (!process.env.DATABASE_URL) {
    console.error("Error: DATABASE_URL is not set in environment or .env.");
    process.exitCode = 1;
    return;
  }

  const prisma = new PrismaClient();
  try {
    const admins = await prisma.admin.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });

    if (admins.length === 0) {
      console.error("Error: No existing Admin accounts were found in PostgreSQL.");
      process.exitCode = 1;
      return;
    }

    if (process.argv.includes("--list")) {
      console.log(`Found ${admins.length} admin account(s):`);
      for (const admin of admins) {
        console.log(
          `- id=${admin.id} role=${admin.role} emailHint=${maskEmail(admin.email)} createdAt=${admin.createdAt.toISOString()}`
        );
      }
      return;
    }

    const emailArg = getArgValue("--email").trim().toLowerCase();
    const idArg = getArgValue("--id").trim();

    let targetAdmin = null;
    if (idArg) {
      targetAdmin = admins.find((a) => a.id === idArg) ?? null;
    } else if (emailArg) {
      targetAdmin =
        admins.find((a) => a.email.trim().toLowerCase() === emailArg) ?? null;
    } else if (admins.length === 1) {
      targetAdmin = admins[0];
      console.log(
        `Single existing admin account detected (id=${targetAdmin.id}, emailHint=${maskEmail(targetAdmin.email)}).`
      );
    } else {
      console.log("Multiple admin accounts exist:");
      for (const admin of admins) {
        console.log(
          `- id=${admin.id} role=${admin.role} emailHint=${maskEmail(admin.email)}`
        );
      }
      const selected = (
        await promptQuestion("Enter target admin ID or exact email: ")
      )
        .trim()
        .toLowerCase();
      targetAdmin =
        admins.find(
          (a) =>
            a.id.toLowerCase() === selected ||
            a.email.trim().toLowerCase() === selected
        ) ?? null;
    }

    if (!targetAdmin) {
      console.error("Error: Matching admin account not found.");
      process.exitCode = 1;
      return;
    }

    let newPassword = process.env.NEW_ADMIN_PASSWORD || "";
    if (!newPassword) {
      newPassword = await promptQuestion(
        "Enter new strong admin password (12+ chars, upper, lower, number, symbol): ",
        { hidden: true }
      );
      const confirmPassword = await promptQuestion(
        "Confirm new admin password: ",
        { hidden: true }
      );
      if (newPassword !== confirmPassword) {
        console.error("Error: Passwords do not match.");
        process.exitCode = 1;
        return;
      }
    }

    const validationError = validateStrongPassword(newPassword);
    if (validationError) {
      console.error(`Error: ${validationError}`);
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.admin.update({
      where: { id: targetAdmin.id },
      data: { password: passwordHash },
    });

    console.log(
      `Success: Password updated for existing admin account (id=${targetAdmin.id}, emailHint=${maskEmail(targetAdmin.email)}). Existing sessions are automatically invalidated.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Error:", err instanceof Error ? err.message : "Unknown failure");
  process.exitCode = 1;
});
