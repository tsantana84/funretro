import { createClient } from "@/lib/supabase/server";
import { CreateBoardForm } from "@/components/create-board-form";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: templates } = await supabase
    .from("board_templates")
    .select("*")
    .eq("is_built_in", true)
    .order("name");

  return (
    <div className="container max-w-2xl mx-auto py-12 px-4 animate-fade-up">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-2 gradient-text">FunRetro</h1>
        <p className="text-muted-foreground text-lg">
          Run better retrospectives with your team
        </p>
      </div>
      <CreateBoardForm templates={templates ?? []} />
    </div>
  );
}
