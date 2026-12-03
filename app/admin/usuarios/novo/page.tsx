import { Card, CardContent } from "@/components/ui/card";
import { NewEditorForm } from "@/features/admin";
import { getChurchOptions } from "@/lib/supabase/queries/admin";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function NewEditorPage() {
  const churches = await getChurchOptions();

  return (
    <div className="max-w-2xl space-y-6">
      <Link
        href="/admin/usuarios"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para editores
      </Link>

      <div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Novo editor
        </h1>
        <p className="mt-2 text-muted-foreground">
          Crie uma conta de editor e vincule a igrejas
        </p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <NewEditorForm churches={churches} />
        </CardContent>
      </Card>
    </div>
  );
}
