import {redirect} from "next/navigation";
import {confirmPaystackPayment} from "../../../../lib/paystack";

export async function GET(request:Request){
  const url=new URL(request.url),reference=url.searchParams.get("reference");
  if(reference&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reference)){
    try{
      const outcome=await confirmPaystackPayment(reference);
      if(outcome!=="paid")console.warn("paystack_callback_review",{reference,outcome});
    }catch{console.error("paystack_callback_verification_failed",{reference});}
    return redirect(`/order/${encodeURIComponent(reference)}`);
  }
  return redirect("/market");
}
