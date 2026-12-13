<?php
/**
 * Plugin Name: מאגרים אטרקציות
 * Description: עמוד אטרקציות למאגרים
 * Version: 1.0
 * Author: מאגרים
 */
if ( ! defined( 'ABSPATH' ) ) exit;

// Bypass PMPro membership restriction for the attractions page
add_filter( 'pmpro_has_membership_access_filter', function( $hasaccess, $post, $user, $levels ) {
    if ( $post && ( $post->post_name === 'attractions' || $post->ID === 7561 ) ) {
        return [ true, $levels ];
    }
    return $hasaccess;
}, 10, 4 );

// ════════════════════════════════════════════════════════════════════════════

define( 'MG_ATR_CATS', [
    'family'   => '👨‍👩‍👧‍👦 פעילות משפחתית',
    'nature'   => '🌿 טבע ושדות',
    'park'     => '🎡 פארק ומשחקים',
    'museum'   => '🏛️ מוזיאון ותערוכה',
    'food'     => '🍕 מסעדות ואוכל',
    'sport'    => '🏊 ספורט ובריכה',
    'art'      => '🎨 סדנאות ויצירה',
    'holy'     => '🕍 מקומות קדושים',
    'culture'  => '🎭 תרבות ובידור',
    'event'    => '📅 אירועים',
    'shopping' => '🛍️ קניות ושוק',
    'kids'     => '🧒 לילדים',
] );

// ── Custom Post Type: attraction ──────────────────────────────────────────

add_action( 'init', function () {
    register_post_type( 'maagarim_atr', [
        'public'      => false,
        'show_ui'     => true,
        'show_in_menu'=> true,
        'menu_icon'   => 'dashicons-star-filled',
        'label'       => 'אטרקציות',
        'supports'    => [ 'title' ],
    ] );
} );

// ── REST Route ────────────────────────────────────────────────────────────

add_action( 'rest_api_init', function () {
    register_rest_route( 'maagarim/v1', '/attractions', [
        'methods'             => [ 'GET', 'POST', 'OPTIONS' ],
        'callback'            => 'mg_atr_handler',
        'permission_callback' => '__return_true',
    ] );
} );

function mg_atr_handler( WP_REST_Request $request ): WP_REST_Response {
    if ( $_SERVER['REQUEST_METHOD'] === 'OPTIONS' ) {
        mg_cors_headers();
        return mg_json( [], 200 );
    }

    $body = $request->get_json_params();
    if ( ! is_array( $body ) ) $body = [];
    // also accept query params
    foreach ( $request->get_query_params() as $k => $v ) {
        if ( ! isset( $body[ $k ] ) ) $body[ $k ] = $v;
    }

    $action = sanitize_key( $body['action'] ?? '' );

    switch ( $action ) {
        case 'form_data':          return mg_atr_form_data();
        case 'email_login':        return mg_atr_email_login( $body );
        case 'get_attractions':    return mg_atr_get( $body );
        case 'add_attraction':     return mg_atr_add( $body );
        case 'my_attractions':     return mg_atr_mine( $body );
        case 'delete_attraction':  return mg_atr_delete( $body );
        default:                   return mg_err( 'פעולה לא מוכרת' );
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────

function mg_atr_meta( int $pid ): array {
    $m = get_post_meta( $pid );
    $g = fn( $k, $d = '' ) => $m[ $k ][0] ?? $d;
    $imgs = json_decode( $g( '_atr_images', '[]' ), true );
    if ( ! is_array( $imgs ) ) $imgs = [];
    return [
        'id'          => (string) $pid,
        'name'        => get_the_title( $pid ),
        'category'    => $g( '_atr_category' ),
        'city'        => (int) $g( '_atr_city', 0 ),
        'neighborhood'=> (int) $g( '_atr_neighborhood', 0 ),
        'address'     => $g( '_atr_address' ),
        'description' => $g( '_atr_description' ),
        'price'       => $g( '_atr_price' ),
        'hours'       => $g( '_atr_hours' ),
        'phone'       => $g( '_atr_phone' ),
        'website'     => $g( '_atr_website' ),
        'pub_email'   => $g( '_atr_email' ),
        'images'      => $imgs,
        'created'     => (int) $g( '_atr_created', 0 ),
    ];
}

function mg_atr_save_images( array $images, int $pid ): array {
    $upload_dir = wp_upload_dir();
    $base_dir   = $upload_dir['basedir'] . '/maagarim-atr';
    $base_url   = $upload_dir['baseurl'] . '/maagarim-atr';
    if ( ! file_exists( $base_dir ) ) {
        wp_mkdir_p( $base_dir );
        file_put_contents( $base_dir . '/index.php', '<?php // silence' );
    }
    $urls = [];
    foreach ( array_slice( $images, 0, 6 ) as $img ) {
        if ( ! is_string( $img ) || strpos( $img, 'data:image/' ) !== 0 ) continue;
        $parts = explode( ',', $img, 2 );
        if ( count( $parts ) !== 2 ) continue;
        $binary = base64_decode( $parts[1], true );
        if ( ! $binary || strlen( $binary ) < 100 ) continue;
        $fname = 'atr-' . $pid . '-' . bin2hex( random_bytes( 4 ) ) . '.jpg';
        if ( file_put_contents( $base_dir . '/' . $fname, $binary ) !== false ) {
            $urls[] = $base_url . '/' . $fname;
        }
    }
    return $urls;
}

// ── Actions ───────────────────────────────────────────────────────────────

function mg_atr_form_data(): WP_REST_Response {
    return mg_json( [
        'ok'            => true,
        'categories'    => MG_ATR_CATS,
        'cities'        => MG_CITIES,
        'neighborhoods' => MG_NEIGHBORHOODS,
    ] );
}

function mg_atr_email_login( array $body ): WP_REST_Response {
    $email = strtolower( sanitize_email( $body['email'] ?? '' ) );
    if ( ! is_email( $email ) ) return mg_err( 'כתובת אימייל לא תקינה' );
    return mg_json( [ 'ok' => true, 'token' => mg_make_token( $email ), 'email' => $email ] );
}

function mg_atr_get( array $body ): WP_REST_Response {
    $city = (int) ( $body['city'] ?? 0 );
    $nh   = (int) ( $body['neighborhood'] ?? 0 );
    $cat  = sanitize_key( $body['category'] ?? '' );

    $mq = [ 'relation' => 'AND' ];
    if ( $city ) $mq[] = [ 'key' => '_atr_city', 'value' => $city, 'type' => 'NUMERIC' ];
    if ( $nh )   $mq[] = [ 'key' => '_atr_neighborhood', 'value' => $nh, 'type' => 'NUMERIC' ];
    if ( $cat )  $mq[] = [ 'key' => '_atr_category', 'value' => $cat ];

    $posts = get_posts( [
        'post_type'      => 'maagarim_atr',
        'post_status'    => 'publish',
        'posts_per_page' => 200,
        'orderby'        => 'date',
        'order'          => 'DESC',
        'meta_query'     => count( $mq ) > 1 ? $mq : [],
    ] );

    $items = array_map( fn( $p ) => mg_atr_meta( $p->ID ), $posts );
    return mg_json( [
        'ok'            => true,
        'attractions'   => $items,
        'categories'    => MG_ATR_CATS,
        'cities'        => MG_CITIES,
        'neighborhoods' => MG_NEIGHBORHOODS,
        'total'         => count( $items ),
    ] );
}

function mg_atr_add( array $body ): WP_REST_Response {
    $email = mg_email_from_token( $body['token'] ?? '' );
    if ( ! $email ) return mg_err( 'לא מאומת – נא להתחבר', 401 );

    $name = mb_substr( strip_tags( $body['name'] ?? '' ), 0, 100 );
    $cat  = sanitize_key( $body['category'] ?? '' );
    $city = (int) ( $body['city'] ?? 0 );

    if ( ! $name ) return mg_err( 'נא להזין שם אטרקציה' );
    if ( ! isset( MG_ATR_CATS[ $cat ] ) ) return mg_err( 'נא לבחור קטגוריה' );
    if ( ! $city || ! isset( MG_CITIES[ $city ] ) ) return mg_err( 'נא לבחור עיר' );

    $post_id = wp_insert_post( [
        'post_type'   => 'maagarim_atr',
        'post_title'  => $name,
        'post_status' => 'publish',
    ], true );

    if ( is_wp_error( $post_id ) ) return mg_err( 'שגיאה ביצירת הרשומה' );

    $imgs = mg_atr_save_images( (array) ( $body['images'] ?? [] ), $post_id );

    $fields = [
        '_atr_email'        => $email,
        '_atr_category'     => $cat,
        '_atr_city'         => $city,
        '_atr_neighborhood' => (int) ( $body['neighborhood'] ?? 0 ),
        '_atr_address'      => mb_substr( strip_tags( $body['address']       ?? '' ), 0, 150 ),
        '_atr_description'  => mb_substr( strip_tags( $body['description']   ?? '' ), 0, 1000 ),
        '_atr_price'        => mb_substr( strip_tags( $body['price']         ?? '' ), 0, 80 ),
        '_atr_hours'        => mb_substr( strip_tags( $body['hours']         ?? '' ), 0, 150 ),
        '_atr_phone'        => mb_substr( strip_tags( $body['contact_phone'] ?? '' ), 0, 20 ),
        '_atr_website'      => esc_url_raw( $body['website'] ?? '' ),
        '_atr_images'       => wp_json_encode( $imgs ),
        '_atr_created'      => time(),
    ];
    foreach ( $fields as $k => $v ) update_post_meta( $post_id, $k, $v );

    return mg_json( [ 'ok' => true, 'id' => (string) $post_id ] );
}

function mg_atr_mine( array $body ): WP_REST_Response {
    $email = mg_email_from_token( $body['token'] ?? '' );
    if ( ! $email ) return mg_err( 'לא מאומת – נא להתחבר', 401 );

    $posts = get_posts( [
        'post_type'      => 'maagarim_atr',
        'post_status'    => 'publish',
        'posts_per_page' => 50,
        'meta_query'     => [ [ 'key' => '_atr_email', 'value' => $email ] ],
    ] );
    $items = array_map( fn( $p ) => mg_atr_meta( $p->ID ), $posts );
    return mg_json( [ 'ok' => true, 'attractions' => $items, 'categories' => MG_ATR_CATS, 'cities' => MG_CITIES ] );
}

function mg_atr_delete( array $body ): WP_REST_Response {
    $email = mg_email_from_token( $body['token'] ?? '' );
    if ( ! $email ) return mg_err( 'לא מאומת – נא להתחבר', 401 );

    $id   = (int) ( $body['id'] ?? 0 );
    $post = $id ? get_post( $id ) : null;
    if ( ! $post || $post->post_type !== 'maagarim_atr' ) return mg_err( 'אטרקציה לא נמצאה' );
    if ( get_post_meta( $id, '_atr_email', true ) !== $email ) return mg_err( 'אין הרשאה', 403 );

    wp_trash_post( $id );
    return mg_json( [ 'ok' => true ] );
}
