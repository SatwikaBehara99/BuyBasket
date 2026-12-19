import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

function isUnconfiguredRemote(src: string) {
  return (
    src.startsWith("http") &&
    !src.includes("utfs.io") &&
    !src.includes("ufs.sh")
  );
}

export default async function BlogDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!id) return notFound();

  let blog;
  try {
    blog = await prisma.blog.findUnique({
      where: { id },
    });
  } catch (error) {
    console.error("DB ERROR:", error);
    return (
      <div className="p-10 text-center text-red-500 dark:text-red-400">
        Database connection failed
      </div>
    );
  }

  if (!blog) return notFound();

  const src = blog.image || "/product-placeholder.svg";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white">
      <div className="bg-white dark:bg-slate-900 py-10 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-4"
          >
            <ArrowLeft size={16} />
            Back to Stories
          </Link>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Published{" "}
            {new Date(blog.createdAt).toLocaleDateString("en-IN", {
              dateStyle: "long",
            })}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
            {blog.title}
          </h1>
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="w-full flex justify-center items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl mb-8 shadow-xs">
          <Image
            src={src}
            alt={blog.title}
            width={640}
            height={380}
            priority
            unoptimized={isUnconfiguredRemote(src)}
            sizes="(max-width: 768px) 92vw, 640px"
            className="max-h-96 w-auto object-contain rounded-xl"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
          <p className="text-slate-700 dark:text-slate-300 text-base sm:text-lg leading-relaxed whitespace-pre-line">
            {blog.description || "No content available"}
          </p>
        </div>
      </article>
    </div>
  );
}
