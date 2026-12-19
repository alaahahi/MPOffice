<?php

// Only what this app changes; the rest comes from the monitorhub/agent package.
return [

    // The monitor page is for admins. The /monitor/api/* endpoints stay open for the Hub.
    'dashboard_middleware' => ['web', 'auth', \App\Http\Middleware\EnsureAdmin::class],

];
