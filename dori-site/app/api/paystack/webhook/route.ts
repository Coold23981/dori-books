import {config} from "../../../../lib/server";
import {confirmPaystackPayment,verifyPaystackWebhook} from "../../../../lib/paystack";
import {readBodyLimited,RequestBodyError} from "../../../../lib/request-security";

export async function POST(request:Request){
  const c=config();
  let raw:Uint8Array;
  try{raw=await readBodyLimited(request,20_000)}
  catch(error){return new Response(error instanceof RequestBodyError?error.message:"Invalid request",{status:error instanceof RequestBodyError?error.status:400})}
  if(!verifyPaystackWebhook(raw,request.headers.get("paystack-signature"),request.headers.get("x-paystack-signature"),c.PAYSTACK_WEBHOOK_SECRET,c.PAYSTACK_SECRET_KEY))return new Response("Invalid signature",{status:401});
  let event:{event?:string;data?:{reference?:unknown}};
  try{event=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw)) as typeof event}catch{return new Response("Invalid event",{status:400});}
  if(!event||typeof event!=="object"||Array.isArray(event))return new Response("Invalid event",{status:400});
  if(event.event!=="charge.success")return new Response("Ignored",{status:200});
  if(typeof event.data?.reference!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.data.reference))return new Response("Invalid reference",{status:400});
  try{
    const outcome=await confirmPaystackPayment(event.data.reference);
    if(outcome==="unconfirmed"){console.warn("paystack_webhook_unconfirmed",{reference:event.data.reference});return new Response("Verification pending",{status:503})}
    if(outcome!=="paid")console.warn("paystack_webhook_review",{reference:event.data.reference,outcome});
    return new Response("OK");
  }catch{console.error("paystack_webhook_verification_failed",{reference:event.data.reference});return new Response("Payment verification failed",{status:503});}
}
