"use client";

import { useState, useEffect } from "react";
import { signOut } from "next-auth/react";
import { Mail, Phone, Eye, EyeOff } from "lucide-react";
import AccountSidebar from "@/components/AccountSidebar";
import { useToast } from "@/context/ToastContext";

export default function AccountPage() {
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [editingName, setEditingName] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const nameRegex = /^[A-Za-z ]{3,40}$/;
  const phoneRegex = /^[6-9]\d{9}$/;
  const passwordRegex =
    /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

  useEffect(() => {
    let active = true;
    fetch("/api/account/update")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setName(data.name || "");
          setGender(data.gender || "");
          setEmail(data.email || "");
          setPhone(data.phone || "");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSave() {
    if (!nameRegex.test(name)) {
      showToast("Name should contain 3–40 letters and spaces.", "error");
      return;
    }
    if (!phoneRegex.test(phone)) {
      showToast("Enter a valid 10-digit mobile number.", "error");
      return;
    }
    if (editingPassword && !passwordRegex.test(newPassword)) {
      showToast("New password is too weak.", "error");
      return;
    }
    if (editingPassword && newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }

    try {
      const res = await fetch("/api/account/update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          gender,
          phone,
          ...(editingPassword && { currentPassword, newPassword }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update profile.", "error");
        return;
      }

      if (data.passwordChanged) {
        showToast(
          "Password updated. Existing sessions invalidated — please sign in again.",
          "success"
        );
        setTimeout(() => {
          signOut({ callbackUrl: "/login" });
        }, 1200);
        return;
      }

      showToast("Profile updated successfully.", "success");
      setEditingName(false);
      setEditingPhone(false);
      setEditingPassword(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      showToast("Something went wrong.", "error");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 md:px-6 py-8">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
        <AccountSidebar />

        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-6 md:p-8 space-y-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              My Profile
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Manage your personal information and security settings.
            </p>
          </div>

          {/* Personal Info */}
          <div className="border-b border-slate-200 dark:border-slate-800 pb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Personal Information
              </h2>
              <button
                type="button"
                onClick={() => setEditingName(!editingName)}
                className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {editingName ? "Cancel" : "Edit"}
              </button>
            </div>

            <label className="block mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              disabled={!editingName}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 text-sm text-slate-900 dark:text-white disabled:opacity-75"
            />

            <div className="mt-5">
              <label className="block mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                Gender
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {["Male", "Female", "Prefer not to say"].map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={!editingName}
                    onClick={() => setGender(option)}
                    className={`rounded-xl border p-3.5 text-sm font-medium transition ${
                      gender === option
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {editingName && (
              <button
                type="button"
                onClick={handleSave}
                className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold"
              >
                Save Changes
              </button>
            )}
          </div>

          {/* Email */}
          <div className="border-b border-slate-200 dark:border-slate-800 pb-8">
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">
              Email Address
            </h2>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="email"
                value={email}
                readOnly
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          {/* Phone */}
          <div className="border-b border-slate-200 dark:border-slate-800 pb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Mobile Number
              </h2>
              <button
                type="button"
                onClick={() => setEditingPhone(!editingPhone)}
                className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {editingPhone ? "Cancel" : "Edit"}
              </button>
            </div>
            <div className="relative">
              <Phone
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="tel"
                value={phone}
                disabled={!editingPhone}
                maxLength={10}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            {editingPhone && (
              <button
                type="button"
                onClick={handleSave}
                className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold"
              >
                Save Changes
              </button>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Change Password
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingPassword(!editingPassword);
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                }}
                className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {editingPassword ? "Cancel" : "Edit"}
              </button>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  placeholder="Current Password"
                  value={currentPassword}
                  disabled={!editingPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3.5 pr-12 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="New Password"
                  value={newPassword}
                  disabled={!editingPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3.5 pr-12 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  disabled={!editingPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3.5 pr-12 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {editingPassword && (
              <button
                type="button"
                onClick={handleSave}
                className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold"
              >
                Update Password
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
