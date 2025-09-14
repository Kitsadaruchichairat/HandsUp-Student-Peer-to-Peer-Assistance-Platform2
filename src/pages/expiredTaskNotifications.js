import supabase from '../supabaseClient';
import './Notifications.css';
export const createExpiredTaskNotification = async ({
    taskId,
}) => {
    try {
        console.log("🔔 Checking for expired task and calling notification RPC for task ID:", taskId);

        if (!taskId) {
            console.error("❌ Task ID is missing.");
            return;
        }

        const { data: taskData, error: taskError } = await supabase
            .from('tasks')
            .select('title, creator_id')
            .eq('id', taskId)
            .single();

        if (taskError || !taskData) {
            console.error("❌ Failed to fetch task data or task not found for ID:", taskId, taskError);
            return;
        }

        const taskTitle = taskData.title;
        const creatorUserId = taskData.creator_id;

        if (!creatorUserId) {
            console.error("❌ Creator user ID is missing for task ID:", taskId);
            return;
        }

        // ✅ แก้ไขตรงนี้: เปลี่ยนเงื่อนไขสถานะจาก 'accepted' เป็น 'applied'
        const { data: acceptedApplicants } = await supabase
            .from('task_applications')
            .select('user_id')
            .eq('task_id', taskId)
            .eq('status', 'applied');

        const { data: creatorData } = await supabase
            .from('users')
            .select('username')
            .eq('id', creatorUserId)
            .single();
        const creatorName = creatorData?.username || 'ผู้ใช้ไม่ระบุชื่อ';

        console.log("Found task and user info. Calling RPCs to notify...");
        console.log("RPC Payload:", { _task_id: taskId, _task_title: taskTitle, _creator_user_id: creatorUserId, _creator_name: creatorName });

        try {
            const { error: creatorError } = await supabase.rpc('create_task_expired_notification_for_creator', {
                _task_id: taskId,
                _task_title: taskTitle,
                _creator_user_id: creatorUserId,
                _creator_name: creatorName,
            });

            if (creatorError) {
                console.error("❌ Creator notification RPC failed:", creatorError);
            } else {
                console.log("✅ Creator notification RPC successful.");
            }
        } catch (rpcError) {
            console.error("💥 Unexpected error calling creator RPC:", rpcError);
        }

        if (acceptedApplicants && acceptedApplicants.length > 0) {
            for (const applicant of acceptedApplicants) {
                const accepterUserId = applicant.user_id;

                const { data: accepterData } = await supabase
                    .from('users')
                    .select('username')
                    .eq('id', accepterUserId)
                    .single();
                const accepterName = accepterData?.username || 'ผู้ใช้ไม่ระบุชื่อ';

                console.log("RPC Payload for accepter:", { _task_id: taskId, _task_title: taskTitle, _accepter_user_id: accepterUserId, _accepter_name: accepterName });

                try {
                    const { error: accepterError } = await supabase.rpc('create_task_expired_notification_for_accepter', {
                        _task_id: taskId,
                        _task_title: taskTitle,
                        _accepter_user_id: accepterUserId,
                        _accepter_name: accepterName,
                    });

                    if (accepterError) {
                        console.error("❌ Accepter notification RPC failed:", accepterError);
                    } else {
                        console.log("✅ Accepter notification RPC successful.");
                    }
                } catch (rpcError) {
                    console.error("💥 Unexpected error calling accepter RPC:", rpcError);
                }
            }
        } else {
            console.log("ℹ️ No accepted applicants found for this task.");
        }
        
        console.log("✅ All notifications processed. Final status for createExpiredTaskNotification.");

    } catch (e) {
        console.error('💥 Unexpected error in createExpiredTaskNotification:', e);
    }
};