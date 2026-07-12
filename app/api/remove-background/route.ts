import { NextRequest, NextResponse } from 'next/server';

// Static token for API authentication
const API_SECRET_TOKEN = process.env.API_SECRET_TOKEN || 'token_gLLldS6J5YpSTA70jsK5GMU6Z41nHME6mfJGRc5gd48FztX4i';

export async function POST(request: NextRequest) {
  try {
    // Token validation
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token || token !== API_SECRET_TOKEN) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Unauthorized - Invalid or missing token' 
        },
        { status: 401 }
      );
    }

    // Get form data
    const formData = await request.formData();
    const file = formData.get('image') as File;
    const quality = parseFloat(formData.get('quality') as string) || 0.85;

    if (!file) {
      return NextResponse.json(
        { 
          success: false,
          error: 'No image file provided' 
        },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid file type. Only images are allowed.' 
        },
        { status: 400 }
      );
    }

    // Import and process image
    const { removeBackground } = await import('@imgly/background-removal');
    const blob = await removeBackground(file, {
      output: {
        quality: quality,
      },
    });

    // Convert blob to buffer
    const buffer = await blob.arrayBuffer();

    // Return processed image
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="processed_${file.name}"`,
      },
    });
  } catch (error) {
    console.error('Background removal error:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to process image', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET(request: NextRequest) {
  // Token validation
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');

  if (!token || token !== API_SECRET_TOKEN) {
    return NextResponse.json(
      { 
        success: false,
        error: 'Unauthorized - Invalid or missing token' 
      },
      { status: 401 }
    );
  }

  return NextResponse.json({
    success: true,
    status: 'ok',
    message: 'Background Removal API is running',
    timestamp: new Date().toISOString(),
    endpoints: {
      remove_background: {
        method: 'POST',
        url: '/api/remove-background',
        description: 'Remove background from image',
        parameters: {
          image: 'File (required) - Image file to process',
          quality: 'Number (optional) - Quality from 0.01 to 1.0 (default: 0.85)'
        },
        headers: {
          authorization: 'Bearer <your-token>'
        }
      }
    }
  });
}
