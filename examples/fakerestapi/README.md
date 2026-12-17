# Revisiting my original collection

I retained the six folders and 32 requests of my technical exercise in a separate, sanitized v2.1 copy. All 27 distinct operations match the [published contract](https://fakerestapi.azurewebsites.net/swagger/v1/swagger.json). The [linked implementation](https://github.com/kasuken/fakerestapi/tree/master/src/FakeRESTApi.Web/Controllers) echoes POST and PUT input. Its delete methods return success without removing a record. I therefore check response shape and identities here and use Gitea for persistence.

I removed inherited Bearer authorization, exporter IDs, name-based status branching and duplicate time checks. The environment supplies the origin and five resource IDs. Relationship checks compare idBook with the selected book. Negative status expectations for empty activity and absent user deletion are source-based hypotheses, unverified against the deployed service.

Import the template and collection in a private current Postman session supporting pm.execution.skipRequest. Inspect the requests before sending. The write switch defaults to no. Use GET only unless you independently establish authorization to send writes. No external collection requests were executed as part of this project. No code from the upstream application is redistributed. Never reuse real credentials in fake user bodies.
