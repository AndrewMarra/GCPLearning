/**
 * index.ts — the entry point that turns our Express app into a Cloud Function.
 *
 * This is the "adapter" between our normal web app and Google's serverless
 * runtime. It's deliberately tiny.
 */
import { http } from '@google-cloud/functions-framework';
import { app } from './app';

// Register our Express `app` as an HTTP-triggered function called "ordersApi".
//
//   • LOCALLY: the Functions Framework runs a little web server that serves
//     `app` (this is what `functions-framework --target=ordersApi` starts).
//   • DEPLOYED: Google Cloud invokes this exact function for each HTTP request.
//
// An Express app is itself a function of the shape (req, res) => ..., which is
// exactly what the Functions Framework expects — so we can hand it over directly
// and every route we defined in app.ts just works, locally and in the cloud.
http('ordersApi', app);
