import { redirect } from "next/navigation";

export default function AdminSuggestionsRedirectPage() {
  redirect("/admin/candidate-requests");
}
