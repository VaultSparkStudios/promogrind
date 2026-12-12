import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleCalculatorRequest } from "./handler.ts";

serve(handleCalculatorRequest);
