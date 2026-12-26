// "use client";

// import { useEffect, useState } from "react";
// import Link from "next/link";

// export default function RegisterPage() {
//   const [form, setForm] = useState({
//     fullName: "",
//     email: "",
//     phone: "",
//     password: "",
//     confirmPassword: "",
//     accountType: "",
//   });

//   const [roles, setRoles] = useState([]);
//   const [rolesLoading, setRolesLoading] = useState(true);
//   const [loading, setLoading] = useState(false);
//   const [message, setMessage] = useState("");
//   const [success, setSuccess] = useState(false);

//   useEffect(() => {
//     let cancelled = false;

//     async function loadRoles() {
//       try {
//         const response = await fetch("/api/auth/register", {
//           cache: "no-store",
//         });

//         const data = await response.json();

//         if (!response.ok || !data.success) {
//           throw new Error(data.message || "Unable to load account types.");
//         }

//         if (cancelled) return;

//         const availableRoles = Array.isArray(data.roles) ? data.roles : [];

//         setRoles(availableRoles);

//         const defaultRole = data.isFirstRegistration
//           ? availableRoles.find((role) => role.name === "ADMIN")
//           : availableRoles.find((role) => role.name === "EMPLOYEE") ||
//             availableRoles[0];

//         setForm((previous) => ({
//           ...previous,
//           accountType: defaultRole?.name || "",
//         }));
//       } catch (error) {
//         if (!cancelled) {
//           setMessage(error.message || "Unable to load account types.");
//         }
//       } finally {
//         if (!cancelled) {
//           setRolesLoading(false);
//         }
//       }
//     }

//     loadRoles();

//     return () => {
//       cancelled = true;
//     };
//   }, []);

//   function handleChange(event) {
//     const { name, value } = event.target;

//     setForm((previous) => ({
//       ...previous,
//       [name]: value,
//     }));
//   }

//   async function handleSubmit(event) {
//     event.preventDefault();
//     setMessage("");
//     setSuccess(false);

//     if (!form.accountType) {
//       setMessage("Please select an account type.");
//       return;
//     }

//     if (form.password !== form.confirmPassword) {
//       setMessage("Passwords do not match.");
//       return;
//     }

//     setLoading(true);

//     try {
//       const response = await fetch("/api/auth/register", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           fullName: form.fullName,
//           email: form.email,
//           phone: form.phone,
//           password: form.password,
//           accountType: form.accountType,
//         }),
//       });

//       const data = await response.json();

//       setMessage(data.message || "Something went wrong.");
//       setSuccess(response.ok);

//       if (response.ok) {
//         setForm({
//           fullName: "",
//           email: "",
//           phone: "",
//           password: "",
//           confirmPassword: "",
//           accountType: roles[0]?.name || "",
//         });
//       }
//     } catch {
//       setMessage("Unable to connect to the server. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-10">
//       <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
//         <div className="mb-8 text-center">
//           <h1 className="text-3xl font-bold tracking-tight text-slate-900">
//             Tyre ERP
//           </h1>
//           <p className="mt-2 text-sm text-slate-500">
//             Create your account
//           </p>
//         </div>

//         <form onSubmit={handleSubmit} className="space-y-5">
//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-700">
//               Full name
//             </label>
//             <input
//               name="fullName"
//               value={form.fullName}
//               onChange={handleChange}
//               required
//               maxLength={150}
//               autoComplete="name"
//               placeholder="Enter your full name"
//               className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
//             />
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-700">
//               Email address
//             </label>
//             <input
//               name="email"
//               type="email"
//               value={form.email}
//               onChange={handleChange}
//               required
//               maxLength={255}
//               autoComplete="email"
//               placeholder="name@example.com"
//               className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
//             />
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-700">
//               Phone number (optional)
//             </label>
//             <input
//               name="phone"
//               type="tel"
//               value={form.phone}
//               onChange={handleChange}
//               maxLength={30}
//               autoComplete="tel"
//               placeholder="Enter phone number"
//               className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
//             />
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-700">
//               Account type
//             </label>

//             {rolesLoading ? (
//               <div className="rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-500">
//                 Loading account types...
//               </div>
//             ) : roles.length === 0 ? (
//               <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
//                 No registration roles are available. Please contact your administrator.
//               </div>
//             ) : (
//               <div className="grid grid-cols-2 gap-3">
//                 {roles.map((role) => (
//                   <label
//                     key={role.id}
//                     className={`flex cursor-pointer items-center justify-center rounded-lg border p-3 text-center text-sm font-medium transition ${
//                       form.accountType === role.name
//                         ? "border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600"
//                         : "border-slate-300 text-slate-600 hover:border-blue-400"
//                     }`}
//                   >
//                     <input
//                       type="radio"
//                       name="accountType"
//                       value={role.name}
//                       checked={form.accountType === role.name}
//                       onChange={handleChange}
//                       className="sr-only"
//                     />
//                     {role.name
//                       .toLowerCase()
//                       .replace(/_/g, " ")
//                       .replace(/\b\w/g, (character) => character.toUpperCase())}
//                   </label>
//                 ))}
//               </div>
//             )}
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-700">
//               Password
//             </label>
//             <input
//               name="password"
//               type="password"
//               value={form.password}
//               onChange={handleChange}
//               required
//               minLength={10}
//               maxLength={72}
//               autoComplete="new-password"
//               placeholder="Minimum 10 characters"
//               className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
//             />
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-slate-700">
//               Confirm password
//             </label>
//             <input
//               name="confirmPassword"
//               type="password"
//               value={form.confirmPassword}
//               onChange={handleChange}
//               required
//               minLength={10}
//               maxLength={72}
//               autoComplete="new-password"
//               placeholder="Enter password again"
//               className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
//             />
//           </div>

//           {message && (
//             <div
//               role="alert"
//               className={`rounded-lg p-3 text-sm ${
//                 success
//                   ? "border border-green-200 bg-green-50 text-green-800"
//                   : "border border-red-200 bg-red-50 text-red-700"
//               }`}
//             >
//               {message}
//             </div>
//           )}

//           <button
//             type="submit"
//             disabled={loading || rolesLoading || roles.length === 0}
//             className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
//           >
//             {loading ? "Creating account..." : "Register account"}
//           </button>
//         </form>

//         <p className="mt-6 text-center text-sm text-slate-600">
//           Already have an account?{" "}
//           <Link
//             href="/login"
//             className="font-semibold text-blue-700 hover:underline"
//           >
//             Login
//           </Link>
//         </p>

//         <p className="mt-5 text-center text-xs text-slate-400">
//           All registrations after the first Administrator account require Admin approval.
//         </p>
//       </div>
//     </main>
//   );
// }



"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const PUBLIC_RESTRICTED_ROLES = [
  "ADMIN",
  "MANAGER",
];

function normalizeRole(value) {
  return String(value ?? "").trim().toUpperCase();
}

function formatRoleName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    accountType: "",
  });

  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [isFirstRegistration, setIsFirstRegistration] =
    useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadRoles() {
      try {
        const response = await fetch(
          "/api/auth/register",
          {
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message ||
              "Unable to load account types."
          );
        }

        if (cancelled) return;

        const availableRoles = (
          Array.isArray(data.roles) ? data.roles : []
        ).filter((role) => {
          const roleName = normalizeRole(role.name);

          if (data.isFirstRegistration) {
            return roleName === "ADMIN";
          }

          return !PUBLIC_RESTRICTED_ROLES.includes(
            roleName
          );
        });

        setRoles(availableRoles);
        setIsFirstRegistration(
          Boolean(data.isFirstRegistration)
        );

        const defaultRole = data.isFirstRegistration
          ? availableRoles.find(
              (role) =>
                normalizeRole(role.name) === "ADMIN"
            )
          : availableRoles.find(
              (role) =>
                normalizeRole(role.name) === "EMPLOYEE"
            ) || availableRoles[0];

        setForm((previous) => ({
          ...previous,
          accountType: defaultRole?.name || "",
        }));
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error.message ||
              "Unable to load account types."
          );
        }
      } finally {
        if (!cancelled) {
          setRolesLoading(false);
        }
      }
    }

    loadRoles();

    return () => {
      cancelled = true;
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage("");
    setSuccess(false);

    if (!form.accountType) {
      setMessage(
        "Please select an account type."
      );
      return;
    }

    if (
      PUBLIC_RESTRICTED_ROLES.includes(
        normalizeRole(form.accountType)
      ) &&
      !isFirstRegistration
    ) {
      setMessage(
        "This account type is not available for public registration."
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
            password: form.password,
            accountType: form.accountType,
          }),
        }
      );

      const data = await response.json();

      setMessage(
        data.message || "Something went wrong."
      );

      setSuccess(response.ok);

      if (response.ok) {
        const defaultRole =
          roles.find(
            (role) =>
              normalizeRole(role.name) ===
              "EMPLOYEE"
          ) || roles[0];

        setForm({
          fullName: "",
          email: "",
          phone: "",
          password: "",
          confirmPassword: "",
          accountType: defaultRole?.name || "",
        });
      }
    } catch {
      setMessage(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Tyre ERP
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Create your account
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Full name
            </label>

            <input
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              required
              maxLength={150}
              autoComplete="name"
              placeholder="Enter your full name"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Email address
            </label>

            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              maxLength={255}
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Phone number (optional)
            </label>

            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              maxLength={30}
              autoComplete="tel"
              placeholder="Enter phone number"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Account type
            </label>

            {rolesLoading ? (
              <div className="rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-500">
                Loading account types...
              </div>
            ) : roles.length === 0 ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                No registration roles are available. Please contact your administrator.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {roles.map((role) => (
                  <label
                    key={role.id}
                    className={`flex cursor-pointer items-center justify-center rounded-lg border p-3 text-center text-sm font-medium transition ${
                      form.accountType === role.name
                        ? "border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600"
                        : "border-slate-300 text-slate-600 hover:border-blue-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value={role.name}
                      checked={
                        form.accountType === role.name
                      }
                      onChange={handleChange}
                      className="sr-only"
                    />

                    {formatRoleName(role.name)}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Password
            </label>

            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={10}
              maxLength={72}
              autoComplete="new-password"
              placeholder="Minimum 10 characters"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Confirm password
            </label>

            <input
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              required
              minLength={10}
              maxLength={72}
              autoComplete="new-password"
              placeholder="Enter password again"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {message && (
            <div
              role="alert"
              className={`rounded-lg p-3 text-sm ${
                success
                  ? "border border-green-200 bg-green-50 text-green-800"
                  : "border border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={
              loading ||
              rolesLoading ||
              roles.length === 0
            }
            className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Creating account..."
              : "Register account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}

          <Link
            href="/login"
            className="font-semibold text-blue-700 hover:underline"
          >
            Login
          </Link>
        </p>

        <p className="mt-5 text-center text-xs text-slate-400">
          All registrations after the first Administrator account require Admin approval.
        </p>
      </div>
    </main>
  );
}
