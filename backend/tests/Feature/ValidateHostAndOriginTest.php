<?php

namespace Tests\Feature;

use App\Http\Middleware\ValidateHostAndOrigin;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class ValidateHostAndOriginTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'security.allowed_hosts' => ['api.desby.ci'],
            'cors.allowed_origins' => ['http://localhost:5173'],
        ]);
    }

    public function test_allows_loopback_host(): void
    {
        $this->assertSame(200, $this->handle(Request::create('http://localhost/api/status'))->getStatusCode());
    }

    public function test_allows_configured_host(): void
    {
        $this->assertSame(200, $this->handle(Request::create('http://api.desby.ci/api/status'))->getStatusCode());
    }

    public function test_rejects_unknown_host(): void
    {
        $this->assertSame(400, $this->handle(Request::create('http://evil.example/api/status'))->getStatusCode());
    }

    public function test_rejects_foreign_origin_on_state_changing_request(): void
    {
        $request = Request::create('http://localhost/api/messages', 'POST', [], [], [], [
            'HTTP_ORIGIN' => 'http://evil.example',
        ]);

        $this->assertSame(403, $this->handle($request)->getStatusCode());
    }

    public function test_allows_configured_origin_on_state_changing_request(): void
    {
        $request = Request::create('http://localhost/api/messages', 'POST', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:5173',
        ]);

        $this->assertSame(200, $this->handle($request)->getStatusCode());
    }

    public function test_allows_request_without_origin(): void
    {
        $this->assertSame(200, $this->handle(Request::create('http://localhost/api/messages', 'POST'))->getStatusCode());
    }

    public function test_does_not_block_read_requests_with_foreign_origin(): void
    {
        $request = Request::create('http://localhost/api/status', 'GET', [], [], [], [
            'HTTP_ORIGIN' => 'http://evil.example',
        ]);

        $this->assertSame(200, $this->handle($request)->getStatusCode());
    }

    private function handle(Request $request): Response
    {
        return (new ValidateHostAndOrigin)->handle($request, fn () => response('ok'));
    }
}
