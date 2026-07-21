import { prisma } from "@/lib/prisma";
import UserProfileClient from "./UserProfileClient";

export default async function UserProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) return <div className="container">Користувача не знайдено</div>;

  const user = await prisma.user.findUnique({
    where: { id },
    include: { worms: { include: { equipment: true } } }
  });

  if (!user) return <div className="container">Користувача не знайдено</div>;

  return <UserProfileClient user={user as any} />;
}
