import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/simulators/naver/auth';
import { approveCancel } from '@/simulators/naver/claimService';
import { toErrorResponse, toInternalErrorResponse } from '@/simulators/naver/errors';
import { createNaverRepository } from '@/simulators/naver/repository';

export async function POST(req: NextRequest, { params }: { params: Promise<{ productOrderId: string }> }) {
  try {
    const repository = createNaverRepository();

    const auth = await authenticate(repository, req.headers.get('authorization'));
    if (!auth.ok) {
      const { status, body } = toErrorResponse(auth.reason, auth.invalidInputs);
      return NextResponse.json(body, { status });
    }

    const { productOrderId } = await params;
    return NextResponse.json(await approveCancel(repository, auth.data, productOrderId, new Date()));
  } catch {
    const { status, body } = toInternalErrorResponse();
    return NextResponse.json(body, { status });
  }
}
