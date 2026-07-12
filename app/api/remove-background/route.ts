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

    // Convert blob to buffer and base64
    const buffer = Buffer.from(await blob.arrayBuffer());
    const base64Image = buffer.toString('base64');
    
    // Get the request URL to build full URLs
    const baseUrl = request.nextUrl.origin;
    const apiUrl = `${baseUrl}/api/remove-background`;

    // Return JSON response with base64 image
    return NextResponse.json({
      success: true,
      message: 'Background removed successfully',
      data: {
        original_filename: file.name,
        processed_filename: `processed_${file.name}`,
        size_bytes: buffer.length,
        size_kb: (buffer.length / 1024).toFixed(2),
        quality: quality,
        format: 'png',
        base64: `data:image/png;base64,${base64Image}`,
        base64_data: base64Image
      },
      urls: {
        base_url: baseUrl,
        api_endpoint: apiUrl
      },
      timestamp: new Date().toISOString()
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
