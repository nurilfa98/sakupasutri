// Halaman /account/profile: mengubah nama sendiri.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton } from "@/components/page-skeletons";
import { ProfileForm } from "@/features/users/components/profile-form";
import { verifySession } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Profil",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <PageHeader title="Profil" backHref="/account" />
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}

async function ProfileContent() {
  const user = await verifySession();
  return (
    <Card>
      <CardContent>
        <ProfileForm user={{ fullName: user.fullName, email: user.email }} />
      </CardContent>
    </Card>
  );
}
